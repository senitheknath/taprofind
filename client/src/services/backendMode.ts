export const usesFirebase =
  import.meta.env.MODE === "firebase" ||
  import.meta.env.MODE === "firebase-emulator" ||
  import.meta.env.VITE_DATA_BACKEND === "firebase";

export const usesFirebaseEmulator =
  import.meta.env.MODE === "firebase-emulator";
