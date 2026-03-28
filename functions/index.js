const functions = require('firebase-functions');
const admin = require('firebase-admin');
admin.initializeApp();

const db = admin.firestore();

/**
 * Webhook handler for SePay.vn
 * Expects SePay to send a POST request when a transaction occurs.
 * Transfer content format: "TP <USER_ID>"
 */
exports.sepayWebhook = functions.https.onRequest(async (req, res) => {
    // 1. Verify the request (Basic security check or SePay API Key check)
    // For SePay, you can check the 'api_key' in the request body if configured

    const data = req.body;

    // Log the incoming transaction for debugging
    console.log('[SePay Webhook] Received transaction:', JSON.stringify(data));

    if (!data || !data.content) {
        return res.status(400).send('Invalid data');
    }

    // 2. Extract User ID from content (e.g., "TP W5Pybrh...")
    const content = data.content.toUpperCase();
    const match = content.match(/TP\s*(\w+)/);

    if (match && match[1]) {
        const uid = match[1];
        console.log(`[SePay Webhook] Detected UID: ${uid}`);

        try {
            const userRef = db.collection('users').doc(uid);
            const userDoc = await userRef.get();

            if (userDoc.exists) {
                // 3. Update user to Pro status
                await userRef.update({
                    isPro: true,
                    role: 'pro',
                    activatedAt: admin.firestore.FieldValue.serverTimestamp(),
                    paymentInfo: {
                        amount: data.amount,
                        transactionId: data.id,
                        reference: data.reference,
                        gateway: 'sepay'
                    }
                });

                console.log(`[SePay Webhook] Successfully activated Pro for user ${uid}`);
                return res.status(200).send('OK - User Activated');
            } else {
                console.warn(`[SePay Webhook] User ${uid} not found in Firestore`);
                return res.status(404).send('User not found');
            }
        } catch (error) {
            console.error('[SePay Webhook] Firestore error:', error);
            return res.status(500).send('Internal Server Error');
        }
    }

    console.log('[SePay Webhook] No valid TP code found in content');
    return res.status(200).send('OK - No Action Taken');
});
