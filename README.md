# Health Metric

An educational Next.js/Firebase application for authenticated sample health logs and comparisons of four binary classifiers. The models use three dataset features: resting blood pressure, cholesterol, and maximum heart rate. Predictions are dataset labels, not calibrated clinical risk or medical advice. Medication and coaching screens are illustrative rules and input simulations, not validated clinical tools.

## Setup

Requires Node.js 22 (Firebase Functions runtime), a Firebase project or local emulators, and the Firebase CLI for emulator/deployment commands.

1. Run `npm ci` and `npm --prefix functions ci`.
2. Configure `.env.local` using the keys listed in `.env.example`. Defaults point to the fictional `demo-health-metric` project rather than a live project.
3. Set `ENCRYPTION_SECRET` in `functions/.env` to a randomly generated secret of at least 16 characters. Do not commit it. The application no longer falls back to a shared default password. Existing encrypted records require their original secret; changing the secret does not migrate them. Use a fresh demo database or explicitly migrate records before rotating a key.
4. Run `npm --prefix functions run train` to regenerate the saved models and evaluation report. Runtime predictions load the saved artifact once per function instance; they never train on a user request.
5. For local use, set `NEXT_PUBLIC_USE_FIREBASE_EMULATORS=true` and start `firebase emulators:start --project demo-health-metric --only auth,functions,firestore`. Then run `npm run dev` and sign up through the local Auth emulator. Emulator ports are Auth 9099, Functions 5001, and Firestore 8080. Use only synthetic data.
6. For a real Firebase project, configure its browser identifiers, deploy functions separately, and leave the emulator flag unset. Browser identifiers are configuration; the encryption secret belongs only on the server.

Every callable requires Firebase authentication and restricts records to the authenticated UID. Supplying someone else's UID or patientId is rejected before reading or writing Firestore. The summary route currently supports self-access, not delegated clinician access.

## Models and evaluation

`functions/models/heart-models.json` stores Gaussian naive Bayes, logistic regression, a trained single-hidden-layer MLP, and a bootstrapped random forest. The MLP and forest now learn from the training data rather than returning fixed parameters.

Training uses seed 546 and a stratified 80/20 split after deduplicating identical feature records and excluding contradictory feature groups. Fixed preprocessing bounds do not depend on the test split. `functions/models/evaluation.json` records the dataset hash, row counts, majority baseline, and held-out confusion matrices. The deployed artifact contains only parameters fitted on the training split. No patient identifiers are available, so patient-level independence cannot be established. The checked-in dataset's provenance and use permissions should be verified before redistribution or further use.

## Verify

- `npm --prefix functions test`: model learning, deterministic training, split separation, cached inference, validation, encryption, and callable authorization regressions.
- `npm run lint` and `npm --prefix functions run lint`
- `npm run build`

The tests run without accessing live patient records. Live authentication, Firebase deployment, and encryption-key migration must be verified in your own test project before deployment. The existing CBC storage format is retained for compatibility; authenticated encryption and managed key rotation are future hardening work.
