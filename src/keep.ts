/** The comics made in this browser. The key lets their maker see the guesses and delete them. */
export type Mine = { id: string; ownerKey: string; expires: number }
const KEY = 'td.comics.v1'

export function myComics(): Mine[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? '[]') as Mine[]
    return list.filter((c) => c.expires > Date.now())
  } catch {
    return []
  }
}

const save = (list: Mine[]) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(list))
  } catch {
    // Without storage the link still works. Only the way back to it is lost.
  }
}
export const keepComic = (c: Mine): void => save([c, ...myComics()])
export const forgetComic = (id: string): void => save(myComics().filter((c) => c.id !== id))
export const keyOf = (id: string): string | undefined => myComics().find((c) => c.id === id)?.ownerKey
