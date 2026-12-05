import React, { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  AlertCircle,
  Check,
  Cloud,
  Download,
  LogIn,
  LogOut,
  Pencil,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import firebaseConfig from '../../firebase-applet-config.json';
import { auth, googleProvider } from '../firebase';
import {
  createBmiRecord,
  deleteBmiRecord,
  NOTES_MAX_LENGTH,
  PERSON_NAME_MAX_LENGTH,
  SavedBmiRecord,
  subscribeUserBmiRecords,
  updateBmiRecord,
  validatePersonDetails,
} from '../services/bmiRecordsService';
import { ADULT_BMI_CATEGORIES, BmiCalculationResult, BmiCategoryId } from '../utils/bmi';

interface CloudRecordsSectionProps {
  currentResult: BmiCalculationResult | null;
  onLoadMeasurement: (heightMeters: string, weightKg: string) => void;
  personInputRef: React.RefObject<HTMLInputElement | null>;
}

type CategoryFilter = 'all' | 'underweight' | 'healthy' | 'overweight' | 'obesity';

function getCategoryMeta(categoryId: BmiCategoryId) {
  return (
    ADULT_BMI_CATEGORIES.find((cat) => cat.id === categoryId) ?? ADULT_BMI_CATEGORIES[1]
  );
}

function formatDateTime(ms: number): string {
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(ms));
}

function formatFirestoreErrorForUser(message: string): string {
  if (message.includes('Quota exceeded')) {
    const upgradeUrl = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/firestore/databases/${firebaseConfig.firestoreDatabaseId}/data?openUpgradeDialog=true`;
    return `Daily Firestore free-tier quota exceeded (resets midnight Pacific). Manage plan: ${upgradeUrl}`;
  }
  if (message.includes('Missing or insufficient permissions')) {
    return 'Permission denied by Firestore security rules. Please verify you are signed in with a verified Google account.';
  }
  if (message.includes('popup-closed-by-user')) {
    return 'Google sign-in popup was closed before completing authentication.';
  }
  return message;
}

export function CloudRecordsSection({
  currentResult,
  onLoadMeasurement,
  personInputRef,
}: CloudRecordsSectionProps) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);

  const [records, setRecords] = useState<SavedBmiRecord[]>([]);
  const [recordsLoading, setRecordsLoading] = useState(false);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [personName, setPersonName] = useState('');
  const [notes, setNotes] = useState('');
  const [formErrors, setFormErrors] = useState<{ name?: string; notes?: string }>({});
  const [saving, setSaving] = useState(false);

  const [editingRecordId, setEditingRecordId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setRecords([]);
        setEditingRecordId(null);
        setConfirmDeleteId(null);
      }
    });
    return unsubscribe;
  }, []);

  const uid = user?.uid ?? null;
  const emailVerified = user?.emailVerified ?? false;

  useEffect(() => {
    if (!authReady || !uid || !emailVerified) {
      setRecordsLoading(false);
      return;
    }

    setRecordsLoading(true);
    setCloudError(null);

    const unsubscribe = subscribeUserBmiRecords(
      uid,
      (loadedRecords) => {
        setRecords(loadedRecords);
        setRecordsLoading(false);
      },
      (err) => {
        setRecordsLoading(false);
        setCloudError(formatFirestoreErrorForUser(err.message));
      }
    );

    return unsubscribe;
  }, [authReady, uid, emailVerified]);

  const handleSignIn = async () => {
    setAuthLoading(true);
    setCloudError(null);
    setStatusMessage(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unable to sign in with Google.';
      setCloudError(formatFirestoreErrorForUser(msg));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    setCloudError(null);
    setStatusMessage(null);
    await signOut(auth);
  };

  const handleSaveRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    setCloudError(null);
    setStatusMessage(null);

    if (!currentResult) {
      setCloudError('Enter a valid height and weight in the calculator above before saving.');
      return;
    }

    const validation = validatePersonDetails(personName, notes);
    if (!validation.isValid) {
      setFormErrors({ name: validation.nameError, notes: validation.notesError });
      return;
    }

    setFormErrors({});
    setSaving(true);

    try {
      const payload = {
        personName: personName.trim(),
        heightMeters: currentResult.heightMeters,
        weightKg: currentResult.weightKg,
        bmi: currentResult.roundedBmi,
        categoryId: currentResult.category.id,
        categoryLabel: currentResult.category.label,
        notes: notes.trim(),
      };

      if (editingRecordId) {
        await updateBmiRecord(editingRecordId, payload);
        setStatusMessage(`Updated cloud record for ${payload.personName}.`);
        setEditingRecordId(null);
      } else {
        await createBmiRecord(payload);
        setStatusMessage(`Saved cloud record for ${payload.personName}.`);
      }

      setPersonName('');
      setNotes('');
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to save record.';
      setCloudError(formatFirestoreErrorForUser(msg));
    } finally {
      setSaving(false);
    }
  };

  const handleStartEdit = (record: SavedBmiRecord) => {
    setEditingRecordId(record.id);
    setPersonName(record.personName);
    setNotes(record.notes);
    setFormErrors({});
    setStatusMessage(null);
    setCloudError(null);
    onLoadMeasurement(record.heightMeters.toFixed(2), record.weightKg.toFixed(1));
    personInputRef.current?.focus();
  };

  const handleCancelEdit = () => {
    setEditingRecordId(null);
    setPersonName('');
    setNotes('');
    setFormErrors({});
  };

  const handleDeleteRecord = async (record: SavedBmiRecord) => {
    setDeletingId(record.id);
    setCloudError(null);
    setStatusMessage(null);
    try {
      await deleteBmiRecord(record.id);
      if (editingRecordId === record.id) {
        handleCancelEdit();
      }
      setConfirmDeleteId(null);
      setStatusMessage(`Removed record for ${record.personName}.`);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to delete record.';
      setCloudError(formatFirestoreErrorForUser(msg));
    } finally {
      setDeletingId(null);
    }
  };

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((rec) => {
      const matchesCategory =
        categoryFilter === 'all'
          ? true
          : categoryFilter === 'obesity'
            ? rec.categoryId === 'obesity_1' ||
              rec.categoryId === 'obesity_2' ||
              rec.categoryId === 'obesity_3'
            : rec.categoryId === categoryFilter;

      if (!matchesCategory) return false;
      if (!q) return true;
      return (
        rec.personName.toLowerCase().includes(q) ||
        rec.notes.toLowerCase().includes(q) ||
        rec.categoryLabel.toLowerCase().includes(q)
      );
    });
  }, [records, searchQuery, categoryFilter]);

  const averageBmi = useMemo(() => {
    if (records.length === 0) return null;
    const sum = records.reduce((acc, rec) => acc + rec.bmi, 0);
    return sum / records.length;
  }, [records]);

  const handleExportCsv = () => {
    if (filteredRecords.length === 0) return;
    const escapeCsv = (val: string) => `"${val.replace(/"/g, '""')}"`;
    const header = [
      'Person',
      'Height (m)',
      'Weight (kg)',
      'BMI (kg/m2)',
      'Category',
      'Notes',
      'Updated',
    ].join(',');
    const rows = filteredRecords.map((r) =>
      [
        escapeCsv(r.personName),
        r.heightMeters.toFixed(2),
        r.weightKg.toFixed(1),
        r.bmi.toFixed(1),
        escapeCsv(r.categoryLabel),
        escapeCsv(r.notes),
        escapeCsv(new Date(r.updatedAtMs).toISOString()),
      ].join(',')
    );
    const csvContent = [header, ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'bmi-records.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <section
      id="records"
      aria-labelledby="cloud-records-heading"
      className="bg-white border border-slate-200 rounded-lg overflow-hidden"
    >
      {/* Section Header */}
      <div className="px-6 py-5 sm:px-8 border-b border-slate-200 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 id="cloud-records-heading" className="text-lg font-semibold text-slate-900">
            Cloud Records Directory
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Save, search, update, and manage BMI measurements for multiple people in private cloud storage.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {!authReady ? (
            <span className="text-xs text-slate-500">Checking account...</span>
          ) : user ? (
            <>
              <span className="text-xs text-slate-600">
                {user.displayName || user.email}
              </span>
              {records.length > 0 && (
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Export CSV</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-md hover:bg-slate-200/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={handleSignIn}
              disabled={authLoading}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{authLoading ? 'Signing in...' : 'Sign in with Google'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Feedback / Error Banner */}
      {cloudError && (
        <div
          role="alert"
          className="px-6 py-3 sm:px-8 bg-rose-50 border-b border-rose-200 flex items-start gap-2.5 text-xs text-rose-800"
        >
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
          <span className="break-words">{cloudError}</span>
        </div>
      )}

      {statusMessage && !cloudError && (
        <div
          role="status"
          className="px-6 py-3 sm:px-8 bg-teal-50 border-b border-teal-200 flex items-center gap-2 text-xs font-medium text-teal-900"
        >
          <Check className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Main Content */}
      {!user ? (
        <div className="px-6 py-10 sm:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6 bg-slate-50/50">
          <div className="space-y-2 max-w-xl">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Cloud className="w-4 h-4 text-teal-700" aria-hidden="true" />
              <span>Connect Cloud Storage to Record People</span>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              Sign in with Google to save BMI measurements for multiple people in Firestore, search
              your saved directory from any device, and export records to CSV. Each account&apos;s
              records remain private to that user.
            </p>
          </div>
          <button
            type="button"
            onClick={handleSignIn}
            disabled={authLoading || !authReady}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogIn className="w-4 h-4" aria-hidden="true" />
            <span>{authLoading ? 'Connecting...' : 'Sign in with Google'}</span>
          </button>
        </div>
      ) : !user.emailVerified ? (
        <div className="px-6 py-8 sm:px-8 text-sm text-amber-800 bg-amber-50">
          Your account email must be verified before saving or reading cloud records.
        </div>
      ) : (
        <div className="divide-y divide-slate-200">
          {/* Save / Edit Form */}
          <form onSubmit={handleSaveRecord} noValidate className="p-6 sm:p-8 bg-slate-50/60 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900">
                {editingRecordId ? 'Update Saved Person Record' : 'Record Current Measurement'}
              </h3>
              {currentResult ? (
                <div className="text-xs font-mono tabular-nums text-slate-600">
                  {currentResult.heightMeters.toFixed(2)} m · {currentResult.weightKg.toFixed(1)} kg ·{' '}
                  <span className="font-semibold text-slate-900">
                    {currentResult.roundedBmi.toFixed(1)} kg/m²
                  </span>{' '}
                  · {currentResult.category.label}
                </div>
              ) : (
                <div className="text-xs text-rose-700">
                  Fix calculator height/weight inputs above before saving.
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
              <div className="md:col-span-4 space-y-1.5">
                <label htmlFor="person-name-input" className="block text-xs font-semibold text-slate-700">
                  Person Name / Identifier
                </label>
                <input
                  ref={personInputRef}
                  id="person-name-input"
                  type="text"
                  maxLength={PERSON_NAME_MAX_LENGTH}
                  value={personName}
                  onChange={(e) => {
                    setPersonName(e.target.value);
                    if (formErrors.name) setFormErrors((prev) => ({ ...prev, name: undefined }));
                  }}
                  placeholder="e.g. Alex Morgan or ID-104"
                  aria-invalid={Boolean(formErrors.name)}
                  className={`w-full px-3.5 py-2 text-sm bg-white border rounded-md focus:outline-none ${
                    formErrors.name
                      ? 'border-rose-500 text-rose-900 focus:ring-2 focus:ring-rose-500/20'
                      : 'border-slate-300 text-slate-900 focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15'
                  }`}
                />
                {formErrors.name && (
                  <p className="text-xs text-rose-700">{formErrors.name}</p>
                )}
              </div>

              <div className="md:col-span-5 space-y-1.5">
                <label htmlFor="person-notes-input" className="block text-xs font-semibold text-slate-700">
                  Notes (Optional)
                </label>
                <input
                  id="person-notes-input"
                  type="text"
                  maxLength={NOTES_MAX_LENGTH}
                  value={notes}
                  onChange={(e) => {
                    setNotes(e.target.value);
                    if (formErrors.notes) setFormErrors((prev) => ({ ...prev, notes: undefined }));
                  }}
                  placeholder="Baseline screening, follow-up, etc."
                  aria-invalid={Boolean(formErrors.notes)}
                  className={`w-full px-3.5 py-2 text-sm bg-white border rounded-md focus:outline-none ${
                    formErrors.notes
                      ? 'border-rose-500 text-rose-900 focus:ring-2 focus:ring-rose-500/20'
                      : 'border-slate-300 text-slate-900 focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15'
                  }`}
                />
                {formErrors.notes && (
                  <p className="text-xs text-rose-700">{formErrors.notes}</p>
                )}
              </div>

              <div className="md:col-span-3 md:pt-5 flex items-center gap-2">
                <button
                  type="submit"
                  disabled={saving || !currentResult}
                  className="flex-1 px-4 py-2 text-sm font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {saving
                    ? 'Saving...'
                    : editingRecordId
                      ? 'Update Record'
                      : 'Save to Cloud'}
                </button>
                {editingRecordId && (
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>
          </form>

          {/* Filter & Metrics Toolbar */}
          <div className="px-6 py-4 sm:px-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
              <span>
                Saved people:{' '}
                <strong className="font-mono tabular-nums text-slate-900">{records.length}</strong>
              </span>
              {averageBmi !== null && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    Group mean BMI:{' '}
                    <strong className="font-mono tabular-nums text-slate-900">
                      {averageBmi.toFixed(1)} kg/m²
                    </strong>
                  </span>
                </>
              )}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="relative">
                <Search
                  className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  aria-label="Search saved people"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by name or note..."
                  className="w-full sm:w-56 pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:bg-white focus:border-teal-700"
                />
              </div>

              <div
                role="tablist"
                aria-label="Filter saved records by category"
                className="flex items-center gap-1 p-1 bg-slate-100 rounded-md overflow-x-auto"
              >
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'underweight', label: 'Underweight' },
                    { id: 'healthy', label: 'Healthy' },
                    { id: 'overweight', label: 'Overweight' },
                    { id: 'obesity', label: 'Obesity' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={categoryFilter === tab.id}
                    onClick={() => setCategoryFilter(tab.id)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      categoryFilter === tab.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Records Table */}
          {recordsLoading ? (
            <div className="px-6 py-10 sm:px-8 text-sm text-slate-500">
              Loading saved records from Firestore...
            </div>
          ) : records.length === 0 ? (
            <div className="px-6 py-10 sm:px-8 text-sm text-slate-600">
              No records saved yet. Compute a measurement in the calculator above, enter a person&apos;s
              name, and click <strong className="font-semibold text-slate-900">Save to Cloud</strong>.
            </div>
          ) : filteredRecords.length === 0 ? (
            <div className="px-6 py-10 sm:px-8 text-sm text-slate-600">
              No saved records match your current search or category filter.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th scope="col" className="py-3 px-6 sm:px-8">
                      Person
                    </th>
                    <th scope="col" className="py-3 px-4">
                      Height
                    </th>
                    <th scope="col" className="py-3 px-4">
                      Weight
                    </th>
                    <th scope="col" className="py-3 px-4">
                      BMI
                    </th>
                    <th scope="col" className="py-3 px-4">
                      Category
                    </th>
                    <th scope="col" className="py-3 px-4 hidden lg:table-cell">
                      Updated
                    </th>
                    <th scope="col" className="py-3 px-6 sm:px-8 text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {filteredRecords.map((rec) => {
                    const catMeta = getCategoryMeta(rec.categoryId);
                    const isEditing = editingRecordId === rec.id;
                    const isConfirmingDelete = confirmDeleteId === rec.id;

                    return (
                      <tr
                        key={rec.id}
                        className={
                          isEditing ? 'bg-teal-50/50' : 'hover:bg-slate-50/70 transition-colors'
                        }
                      >
                        <td className="py-3.5 px-6 sm:px-8 max-w-[240px]">
                          <p className="font-medium text-slate-900 truncate">{rec.personName}</p>
                          {rec.notes && (
                            <p className="text-xs text-slate-500 truncate mt-0.5">{rec.notes}</p>
                          )}
                        </td>
                        <td className="py-3.5 px-4 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                          {rec.heightMeters.toFixed(2)} m
                        </td>
                        <td className="py-3.5 px-4 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                          {rec.weightKg.toFixed(1)} kg
                        </td>
                        <td className="py-3.5 px-4 font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                          {rec.bmi.toFixed(1)}
                        </td>
                        <td
                          className={`py-3.5 px-4 text-xs font-semibold whitespace-nowrap ${catMeta.textClass}`}
                        >
                          <span aria-hidden="true" className="mr-1.5">
                            {catMeta.glyph}
                          </span>
                          {rec.categoryLabel}
                        </td>
                        <td className="py-3.5 px-4 text-xs font-mono text-slate-500 whitespace-nowrap hidden lg:table-cell">
                          {formatDateTime(rec.updatedAtMs)}
                        </td>
                        <td className="py-3.5 px-6 sm:px-8 text-right whitespace-nowrap">
                          {isConfirmingDelete ? (
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                disabled={deletingId === rec.id}
                                onClick={() => void handleDeleteRecord(rec)}
                                className="px-2.5 py-1 text-xs font-semibold text-white bg-rose-700 rounded-sm hover:bg-rose-800 disabled:opacity-50 cursor-pointer"
                              >
                                {deletingId === rec.id ? 'Deleting...' : 'Confirm'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                title="Load measurements into calculator"
                                onClick={() =>
                                  onLoadMeasurement(
                                    rec.heightMeters.toFixed(2),
                                    rec.weightKg.toFixed(1)
                                  )
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-sm transition-colors cursor-pointer"
                              >
                                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Load</span>
                              </button>
                              <button
                                type="button"
                                title="Edit record"
                                onClick={() => handleStartEdit(rec)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-sm transition-colors cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                title="Delete record"
                                onClick={() => setConfirmDeleteId(rec.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:text-rose-900 hover:bg-rose-50 rounded-sm transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Delete</span>
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
