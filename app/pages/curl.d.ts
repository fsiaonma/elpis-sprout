declare module '$elpisCurl' {
  const curl: (options: Record<string, unknown>) => Promise<any>
  export default curl
}
