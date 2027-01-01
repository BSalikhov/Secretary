/** The form of a name used to sign in: "Mum ", "mum" and "MUM" are one person. Shared with the server. */
export const loginOf = (name: string) => name.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase()
export const MAX_NAME = 40
