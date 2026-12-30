export function readiness(env, connected) {
  const has = (...keys) => keys.every(key => Boolean(env[key]?.trim()));
  return {
    chat: connected && has("ACCESS_TOKEN_SECRET", "REFRESH_TOKEN_SECRET"),
    avatarsConfigured: has("CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET"),
  };
}
