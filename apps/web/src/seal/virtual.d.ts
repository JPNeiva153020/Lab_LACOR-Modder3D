declare module 'virtual:lacor-seal' {
  /** null no desenvolvimento e nos testes: o selo só existe no site publicado. */
  const seal: { salt: string; homes: string[]; note: string; mark: string } | null;
  export default seal;
}
