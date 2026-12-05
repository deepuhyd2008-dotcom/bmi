import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db } from '../firebase';
import { BmiCategoryId } from '../utils/bmi';
import { handleFirestoreError, OperationType } from '../utils/firestoreErrors';

export const COLLECTION_PATH = 'bmiRecords';
export const PERSON_NAME_MIN_LENGTH = 1;
export const PERSON_NAME_MAX_LENGTH = 80;
export const NOTES_MAX_LENGTH = 240;

export interface SavedBmiRecord {
  id: string;
  ownerId: string;
  personName: string;
  heightMeters: number;
  weightKg: number;
  bmi: number;
  categoryId: BmiCategoryId;
  categoryLabel: string;
  notes: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface SaveBmiRecordInput {
  personName: string;
  heightMeters: number;
  weightKg: number;
  bmi: number;
  categoryId: BmiCategoryId;
  categoryLabel: string;
  notes?: string;
}

export function validatePersonDetails(
  personName: string,
  notes: string
): { isValid: boolean; nameError?: string; notesError?: string } {
  const trimmedName = personName.trim();
  const trimmedNotes = notes.trim();
  let nameError: string | undefined;
  let notesError: string | undefined;

  if (trimmedName.length < PERSON_NAME_MIN_LENGTH) {
    nameError = 'Enter a person name or identifier (1–80 characters).';
  } else if (trimmedName.length > PERSON_NAME_MAX_LENGTH) {
    nameError = `Person name must be ${PERSON_NAME_MAX_LENGTH} characters or fewer.`;
  }

  if (trimmedNotes.length > NOTES_MAX_LENGTH) {
    notesError = `Notes must be ${NOTES_MAX_LENGTH} characters or fewer.`;
  }

  return {
    isValid: !nameError && !notesError,
    nameError,
    notesError,
  };
}

function timestampToMs(val: unknown): number {
  if (val instanceof Timestamp) {
    return val.toMillis();
  }
  return Date.now();
}

export function subscribeUserBmiRecords(
  ownerId: string,
  onRecords: (records: SavedBmiRecord[]) => void,
  onError: (err: Error) => void
): () => void {
  const recordsQuery = query(
    collection(db, COLLECTION_PATH),
    where('ownerId', '==', ownerId),
    limit(100)
  );

  return onSnapshot(
    recordsQuery,
    (snapshot) => {
      const items: SavedBmiRecord[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          ownerId: String(data.ownerId ?? ''),
          personName: String(data.personName ?? ''),
          heightMeters: Number(data.heightMeters ?? 0),
          weightKg: Number(data.weightKg ?? 0),
          bmi: Number(data.bmi ?? 0),
          categoryId: (data.categoryId as BmiCategoryId) ?? 'healthy',
          categoryLabel: String(data.categoryLabel ?? ''),
          notes: typeof data.notes === 'string' ? data.notes : '',
          createdAtMs: timestampToMs(data.createdAt),
          updatedAtMs: timestampToMs(data.updatedAt),
        };
      });

      items.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
      onRecords(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, COLLECTION_PATH);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function createBmiRecord(input: SaveBmiRecordInput): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('You must sign in with Google before saving records.');
  }

  const trimmedName = input.personName.trim().slice(0, PERSON_NAME_MAX_LENGTH);
  const trimmedNotes = (input.notes ?? '').trim().slice(0, NOTES_MAX_LENGTH);

  const newDocRef = doc(collection(db, COLLECTION_PATH));
  const payload: Record<string, unknown> = {
    ownerId: uid,
    personName: trimmedName,
    heightMeters: Number(input.heightMeters.toFixed(2)),
    weightKg: Number(input.weightKg.toFixed(1)),
    bmi: Number(input.bmi.toFixed(1)),
    categoryId: input.categoryId,
    categoryLabel: input.categoryLabel,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (trimmedNotes.length > 0) {
    payload.notes = trimmedNotes;
  }

  try {
    await setDoc(newDocRef, payload);
    return newDocRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${COLLECTION_PATH}/${newDocRef.id}`);
  }
}

export async function updateBmiRecord(
  recordId: string,
  input: SaveBmiRecordInput
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('You must sign in with Google before updating records.');
  }

  const trimmedName = input.personName.trim().slice(0, PERSON_NAME_MAX_LENGTH);
  const trimmedNotes = (input.notes ?? '').trim().slice(0, NOTES_MAX_LENGTH);
  const docPath = `${COLLECTION_PATH}/${recordId}`;

  try {
    await updateDoc(doc(db, COLLECTION_PATH, recordId), {
      personName: trimmedName,
      heightMeters: Number(input.heightMeters.toFixed(2)),
      weightKg: Number(input.weightKg.toFixed(1)),
      bmi: Number(input.bmi.toFixed(1)),
      categoryId: input.categoryId,
      categoryLabel: input.categoryLabel,
      notes: trimmedNotes,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function deleteBmiRecord(recordId: string): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('You must sign in with Google before deleting records.');
  }

  const docPath = `${COLLECTION_PATH}/${recordId}`;
  try {
    await deleteDoc(doc(db, COLLECTION_PATH, recordId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}
