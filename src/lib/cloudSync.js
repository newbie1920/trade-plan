import { db } from './firebase';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';

export const cloudSync = {
    /**
     * Remove undefined values recursively as Firestore doesn't support them
     */
    sanitize(obj) {
        if (obj === undefined) return null;
        if (obj === null || typeof obj !== 'object') return obj;

        if (Array.isArray(obj)) {
            return obj.map(item => this.sanitize(item));
        }

        const newObj = {};
        Object.keys(obj).forEach(key => {
            const val = obj[key];
            if (val !== undefined) {
                newObj[key] = this.sanitize(val);
            }
        });
        return newObj;
    },

    /**
     * Upload local data to Firestore
     * @param {string} uid User ID
     * @param {string} key Storage key (e.g., 'trades', 'plans')
     * @param {any} data Data to upload
     */
    async uploadData(uid, key, data) {
        if (!uid) return;
        try {
            let sanitizedData = this.sanitize(data);

            // Check for size limits (Firestore max 1MB)
            const serialized = JSON.stringify(sanitizedData);
            const size = new TextEncoder().encode(serialized).length;

            if (size > 1000000) { // ~0.95MB limit to be safe
                console.warn(`[CloudSync] Data for ${key} is too large (${(size / 1024 / 1024).toFixed(2)}MB). Attempting to trim...`);
                if (key === 'archived_ai_plans' && Array.isArray(sanitizedData)) {
                    sanitizedData = sanitizedData.slice(0, 20); // Aggressive trim
                } else if (Array.isArray(sanitizedData)) {
                    sanitizedData = sanitizedData.slice(0, sanitizedData.length / 2);
                }
            }

            const docRef = doc(db, "users", uid, "storage", key);
            await setDoc(docRef, {
                data: sanitizedData,
                updatedAt: new Date().toISOString()
            }, { merge: true });
            console.log(`[CloudSync] Uploaded ${key}`);
        } catch (error) {
            console.error(`[CloudSync] Failed to upload ${key}:`, error);
        }
    },

    /**
     * Download data from Firestore
     * @param {string} uid User ID
     * @param {string} key Storage key
     * @returns {Promise<any>} The stored data or null
     */
    async downloadData(uid, key) {
        if (!uid) return null;
        try {
            const docRef = doc(db, "users", uid, "storage", key);
            const docSnap = await getDoc(docRef);

            if (docSnap.exists()) {
                console.log(`[CloudSync] Downloaded ${key}`);
                return docSnap.data().data;
            }
            return null;
        } catch (error) {
            console.error(`[CloudSync] Failed to download ${key}:`, error);
            return null;
        }
    },

    /**
     * Download ALL critical user data to local store
     * @param {string} uid User ID
     * @param {Object} store Local store instance
     */
    async syncDownAll(uid, store) {
        if (!uid) return;

        const keysToSync = ['trades', 'setups', 'plans', 'archived_ai_plans', 'assassin_evolution_config', 'assassin_evolution_population'];

        for (const key of keysToSync) {
            const data = await this.downloadData(uid, key);
            if (data) {
                await store.set(key, data);
            }
        }
        console.log('[CloudSync] Full sync complete');
    }
};
