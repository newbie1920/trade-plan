/**
 * EvolutionDatabase.js - Persistent "Long-Term Memory" for Prophet Neural IQ
 * Uses IndexedDB to store massive datasets:
 * 1. Market Data (Candles) - For deep learning patterns.
 * 2. Memories (Lessons) - Why the AI made a decision.
 * 3. Genomes (Snapshots) - Evolution milestones.
 */

const DB_NAME = 'ProphetNeuralMemory';
const DB_VERSION = 2;

const STORES = {
    CANDLES: 'candles',
    MEMORIES: 'memories',
    GENOMES: 'genomes'
};

class EvolutionDatabase {
    constructor() {
        this.db = null;
        this.initPromise = this.init();
    }

    async init() {
        if (this.db) return this.db;

        return new Promise((resolve, reject) => {
            const request = indexedDB.open(DB_NAME, DB_VERSION);

            request.onerror = (event) => {
                console.error("Neural Memory Access Denied:", event.target.error);
                reject(event.target.error);
            };

            request.onsuccess = (event) => {
                this.db = event.target.result;
                console.log("Neural Memory Online v23.0");
                resolve(this.db);
            };

            request.onupgradeneeded = (event) => {
                const db = event.target.result;
                const oldVersion = event.oldVersion;

                // 1. Candles Store (Composite Key: [asset, timeframe, timestamp])
                if (!db.objectStoreNames.contains(STORES.CANDLES)) {
                    const candleStore = db.createObjectStore(STORES.CANDLES, { keyPath: ['asset', 'tf', 'timestamp'] });
                    candleStore.createIndex('asset_tf', ['asset', 'tf'], { unique: false });
                }

                // 2. Memories Store (Lessons learned)
                if (!db.objectStoreNames.contains(STORES.MEMORIES)) {
                    const memoryStore = db.createObjectStore(STORES.MEMORIES, { keyPath: 'id', autoIncrement: true });
                    memoryStore.createIndex('type', 'type', { unique: false });
                    memoryStore.createIndex('timestamp', 'timestamp', { unique: false });
                }

                // v2 Upgrade: Add asset index to Memories if missing
                if (db.objectStoreNames.contains(STORES.MEMORIES)) {
                    const memStore = request.transaction.objectStore(STORES.MEMORIES);
                    if (!memStore.indexNames.contains('asset')) {
                        memStore.createIndex('asset', 'asset', { unique: false });
                    }
                }

                // 3. Genomes Store (Evolution Snapshots)
                // v2: Change keyPath from 'level' to ['asset', 'level']
                if (db.objectStoreNames.contains(STORES.GENOMES)) {
                    if (oldVersion < 2) {
                        db.deleteObjectStore(STORES.GENOMES);
                    }
                }

                if (!db.objectStoreNames.contains(STORES.GENOMES)) {
                    db.createObjectStore(STORES.GENOMES, { keyPath: ['asset', 'level'] });
                }
            };
        });
    }

    /**
     * Save a batch of candles efficiently
     * @param {string} asset 
     * @param {string} tf 
     * @param {Array} candles 
     */
    async saveCandles(asset, tf, candles) {
        await this.initPromise;
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([STORES.CANDLES], 'readwrite');
            const store = transaction.objectStore(STORES.CANDLES);

            candles.forEach(candle => {
                store.put({
                    asset,
                    tf,
                    timestamp: candle.timestamp,
                    open: candle.open,
                    high: candle.high,
                    low: candle.low,
                    close: candle.close,
                    volume: candle.volume
                });
            });

            transaction.oncomplete = () => resolve(true);
            transaction.onerror = (e) => reject(e.target.error);
        });
    }

    /**
     * Retrieve candles by range
     */
    async getCandles(asset, tf, limit = 5000) {
        await this.initPromise;
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([STORES.CANDLES], 'readonly');
            const store = transaction.objectStore(STORES.CANDLES);
            const index = store.index('asset_tf');
            const range = IDBKeyRange.only([asset, tf]);

            // We want the LATEST candles, so we iterate backwards (PREV)
            const request = index.openCursor(range, 'prev');
            const results = [];

            request.onsuccess = (event) => {
                const cursor = event.target.result;
                if (cursor && results.length < limit) {
                    results.push(cursor.value);
                    cursor.continue();
                } else {
                    // Reverse to return chronological order (Oldest -> Newest)
                    resolve(results.reverse());
                }
            };
            request.onerror = (e) => reject(e.target.error);
        });
    }

    /**
     * Diagnostic: Check storage usage
     */
    async getUsageStats() {
        await this.initPromise;
        return new Promise((resolve) => {
            const transaction = this.db.transaction([STORES.CANDLES, STORES.MEMORIES], 'readonly');
            const candleStore = transaction.objectStore(STORES.CANDLES);
            const memoryStore = transaction.objectStore(STORES.MEMORIES);

            const stats = {
                candles: 0,
                memories: 0
            };

            const countReq1 = candleStore.count();
            countReq1.onsuccess = () => { stats.candles = countReq1.result; };

            const countReq2 = memoryStore.count();
            countReq2.onsuccess = () => {
                stats.memories = countReq2.result;
                resolve(stats);
            };
        });
    }
}

export const neuralDB = new EvolutionDatabase();
export default neuralDB;
