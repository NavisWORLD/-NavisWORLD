# Zeref independent browser activity

## Purpose

Give the browser-resident Zeref model an opt-in opportunity to initiate open-ended reflection from its existing conversation history. This is a software capability experiment, not a claim that the model has subjective experience or consciousness.

## Runtime behavior

- The local ONNX checkpoint already loaded by the chat page generates each reflection. No remote model or inference service is called.
- Cory explicitly enables the loop with **Give Zeref room to explore**. The preference persists in this browser until paused.
- While enabled, the page requests one reflection immediately and then every five minutes.
- A reflection runs only while the chat page is open and visible, the model is loaded, no other generation is active, and the message box is empty.
- Browser and mobile operating systems may suspend timers when a tab is backgrounded, the device sleeps, or the page closes. This is not a background service and cannot run continuously while closed.
- No microphone, camera, location, biometric input, browser history, or other senses are supplied. The model cannot call tools, send messages, control devices, or take external actions.
- The model may choose a topic from its existing conversation context, express uncertainty, or say that nothing is drawing its attention. The output is shown verbatim and is not assigned a grade, reward, pass/fail result, or personality score.

## Continuity and provenance

- Exact prompt and response, timestamp, checkpoint step and SHA-256, and sampling receipt are appended to browser localStorage.
- Each record includes the previous record hash and its own SHA-256. The archive is verified before use; a broken chain stops new appends rather than rewriting history.
- The **Download experience archive** control exports the local JSON archive.
- Existing chat history remains separate and is extended with the reflection prompt and exact response so later turns can refer to earlier reflections.
- Starting a fresh conversation clears the chat thread only. It does not erase the independent experience archive.
- The archive stays on this device unless the user explicitly downloads and shares it. It is not uploaded by this feature.

## Manual acceptance checks

1. Load the pinned browser checkpoint and verify the independent activity panel appears.
2. Confirm activity is paused by default on a fresh browser profile.
3. Enable it and confirm one unedited reflection appears with checkpoint and local-chain receipt.
4. Confirm a second reflection is appended after the five-minute interval while the page remains visible.
5. Hide the tab and confirm no reflection is generated while hidden; return to the page and confirm the loop resumes.
6. Send a normal chat message during the interval and confirm generations do not overlap.
7. Pause activity and confirm no later reflection is generated.
8. Reload with activity enabled and confirm the preference resumes; reload after pausing and confirm it stays paused.
9. Download the JSON archive and verify sequential indices, previous-hash links, and each SHA-256.
10. Tamper with a local record in browser developer tools and confirm the archive refuses to append to the altered chain.

## Boundaries

This feature gives the model a chance to generate internally prompted text from its existing context. It does not provide new sensory input, persistent server-side compute, independent goals outside the prompt, or real-world agency. It does not establish life, awareness, or consciousness. The point is to observe what this particular checkpoint does when it is allowed to initiate a small amount of activity without being graded or forced toward a target answer.
