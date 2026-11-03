declare module 'pako' {
  export function inflate(
    data: Uint8Array | ArrayBuffer,
    options?: { to?: 'string'; raw?: boolean }
  ): Uint8Array;
  export function deflate(
    data: Uint8Array | string,
    options?: { level?: number; raw?: boolean }
  ): Uint8Array;
}

