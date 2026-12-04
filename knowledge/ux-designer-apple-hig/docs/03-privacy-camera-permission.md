# Privacy and camera permission (Apple HIG + MDN)

**Sources:**
- HIG "Privacy": https://developer.apple.com/design/human-interface-guidelines/privacy
- MDN `MediaDevices.getUserMedia()`: https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia
- MDN "Secure contexts": https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Secure_Contexts

## HIG (quoted)
- "Request access only to data that you actually need."
- "Request permission only when your app clearly needs access to the data or resource. ... Ideally, wait to request
  permission until people actually use an app feature that requires" it.
- "**Avoid requesting permission at launch** unless the data or resource is required for your app to function."
- "Write copy that clearly describes how your app uses the ability, data, or resource you're requesting. ... Aim for a brief,
  complete sentence".
- "Be transparent about how your app collects and uses people's data."

## Scanner flow
1. Launch shows **Scan** and **Upload photo**. There is no permission prompt.
2. Tapping **Scan** shows a short pre-prompt line above the system prompt area: "Scanner uses your camera to photograph
   pages. Photos stay on this device." Then `getUserMedia` is called.
3. Denied (`NotAllowedError`) → inline message: "Camera access is off. You can still upload a photo, or turn on camera
   access in your browser's site settings." with **Upload Photo**. No dead end.
4. No camera (`NotFoundError`) → go straight to **Upload Photo**.
5. Camera access needs a secure context (HTTPS or localhost). Netlify serves HTTPS.
