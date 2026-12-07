# IELTS learning workflow release — 2026-12-07

Subsequent acceptance and quota update: see [Free credit quota and completed live acceptance](ielts-free-quota-acceptance-20261207.md). The historical 3/day and pending-acceptance statements below describe the first release, and are superseded by that report.

## Full practice paper and checks

One original Academic teaching paper replaces any implication that 2,000 generated template IDs are validated papers. Three original reading passages (2,150–2,750 words combined), 40 reading questions, four original listening scripts with 40 questions, two writing prompts and Speaking Parts 1–3. All 80 objective questions have accepted answers, an exact source quotation and an explanation. Reading includes completion, identification, and TRUE/FALSE/NOT GIVEN or YES/NO/NOT GIVEN; listening includes completion and multiple choice. This limited mix is not coverage of every official question type.

The browser checks duplicate IDs/questions, missing evidence and invalid answer limits before opening a paper. Separate regression tests verify the 40/40/3/4 blueprint and reading length. This validates internal consistency, not external difficulty or a calibrated Band. Questions and fictional case studies are original LTU teaching content. No official or competitor papers/audio were copied.

Listening uses browser synthesis, one play per part during the test, repeat playback afterwards. Device-dependent synthetic speech is **not equivalent to official recordings**; 30 minutes is the platform's answer window. Reading and Writing use 60-minute windows. Persisted deadlines continue across reloads. Submitted answers cannot be changed through the ordinary UI; local browser data is not a secure high-stakes examination store. Blank answers score zero, answer normalization ignores case/extra whitespace, spelling and word limits remain enforced. Writing has word counts and separate AI handoff, never automatic Band estimates.

Official structure reference: https://ielts.org/take-a-test/test-types/ielts-academic-test/ . Scoring reference: https://ielts.org/take-a-test/your-results/ielts-scoring-in-detail . External familiarisation: https://cdielts.gelielts.com/ . Our interface and recordings are not claimed to be 100% identical.

## Actual recordings

The learning workspace decodes the actual MediaRecorder output, mixes channels to mono, measures duration and RMS energy in 20ms frames, identifies internal low-energy gaps of at least 0.7 seconds, separates trailing silence, and offers timestamp replay. This is an energy estimate, **not** phonetic/hesitation detection or an official pronunciation rating. Noise and quiet speech affect it. Previous recording measurements are shown with comparability caveats.

Downloads are canonical 16kHz mono PCM16 WAV. The student can consent and press “直接分析這份錄音” in the recording workspace without downloading or uploading again. The fallback cloud form also accepts the downloaded WAV. Rechecking the same in-memory recording uses the same request UUID. Recording the same question again includes the preceding transcript for evidence-based comparison; a recording result creates a targeted speaking retry note. The existing review endpoint validates WAV headers, data sizes, byte-derived 10–180s duration and nontrivial signal; no client duration is trusted. The raw recording is sent once to OpenAI transcription, then the recognised text to the existing coach. Results include actual recognised transcript, file duration and overall recognised words/minute, alongside diagnosis, same-question model, breakdown and targeted retry. Recognition is fallible; no transcript-based pronunciation score is invented. WAV bytes are not saved to database or logs; only transcript and feedback enter the owner's existing RLS-protected history. Logout clears the file selection and consent.

Transcription uses `gpt-4o-mini-transcribe`, documented compatible with `/v1/audio/transcriptions` until 2027-02-26. This application's trial ends **earlier**, 2026-12-30 20:45 Taipei. Migration is necessary before extending the trial; do not remove the expiry merely to keep an old model working. Docs checked 2026-12-07: https://developers.openai.com/api/docs/guides/speech-to-text and https://developers.openai.com/api/docs/models/gpt-4o-mini-transcribe .

## Retry and progress

Objective mock errors are automatically added to the existing local notebook with question, context, accepted answers, word limit, evidence and explanation. New objective answers are actually checked. Correct checks advance 1/3/7/14/30-day intervals, mistakes reset the interval. Revealing the explanation makes that attempt practice rather than independent retrieval. The previous self-declared “remembered” action no longer advances mastery.

Open-ended notes hand off the original prompt, gap, success condition and new response to cloud `retry` mode. A strict schema requires passed/feedback/evidence/next_task; the coach is instructed to quote the student's new response, reject prompt-injection attempts and not pass exposed-answer practice. The client applies the returned check to the original local note and retains feedback/evidence. This is AI study feedback, not independently certified attainment. Review history belongs to the signed-in account; local notes/recording measurements remain device-local and exportable. There is no claim of new cloud notebook synchronization.

## Cost and security

Same encrypted dedicated API key, same Supabase Free project, same shared atomic **3 attempts per verified member per Taipei day / 500 total trial attempts**, including failures. Audio reserves that same ticket **before** either transcription or coaching; it does not receive a separate allowance. Invalid or unconsented files are rejected before provider calls. One transcription call plus one bounded coach call maximum, no automatic paid retry, no tools, no new storage buckets, services, plan upgrade, billing method or auto-reload. Raw bodies are bounded. Existing expiry and key protections remain in place. Payment checkout remains closed; zero paid orders were observed.

No quota was reset and no test users were inserted into production. At validation, the existing owner had used all 3 daily attempts (2 completed, 1 failed); new real-account recording/retry provider acceptance is **not yet verified**. Do not describe mocked provider tests as a real learner recording result. After the normal daily allowance renews, an actual consenting student's 10–180s recording should be submitted, transcript checked against playback, targeted retry completed and its due date inspected.

## Validation

`scripts/test-ielts-practice.mjs`: 80 evidence keys, blueprint and word count; duplicate/missing evidence/invalid limits; blanks/case/word limits; interval advancement/reset; synthetic PCM pause and silence fixtures; corrupt, quiet and short WAV rejection; authenticated audio consent and shared quota before provider calls; mocked transcription-to-coach integration; no raw audio in stored result; strict retry shape. Existing cloud/key/teaching/academy/payment tests also pass.

Local browser: listening → reading → writing submission; intentionally correct/wrong/blank responses produce 1/40 results; submitted writing preserved; mistakes reach notebook; correcting FALSE yields actual success feedback. 390px mobile speaking view has 18px body text and no horizontal overflow. No microphone was activated or ambient user audio captured for agent testing. Production deployment and real-account acceptance are tracked separately.
