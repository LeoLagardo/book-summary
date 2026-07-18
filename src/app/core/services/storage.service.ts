import { Injectable, inject } from '@angular/core';
import { Storage, ref, uploadBytes, getDownloadURL, deleteObject } from '@angular/fire/storage';

@Injectable({
  providedIn: 'root'
})
export class StorageService {
  private storage = inject(Storage);

  async uploadCover(file: File, bookId: string): Promise<string> {
    const fileExtension = file.name.split('.').pop();
    const filePath = `covers/${bookId}_${Date.now()}.${fileExtension}`;
    const storageRef = ref(this.storage, filePath);

    const snapshot = await uploadBytes(storageRef, file);
    const downloadUrl = await getDownloadURL(snapshot.ref);
    return downloadUrl;
  }

  async deleteCover(url: string): Promise<void> {
    if (!url || !url.startsWith('http')) return;
    try {
      const storageRef = ref(this.storage, url);
      await deleteObject(storageRef);
    } catch (e) {
      console.warn('Could not delete cover from Firebase Storage:', e);
    }
  }
}
