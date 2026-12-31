// Remembers what each list page last showed, so going back to it is instant while the
// newest data loads in the background. Only in memory: a refresh or a log out empties it.
const pages = new Map()

export const recall = (userId, page) => pages.get(`${userId}/${page}`) ?? null
export const remember = (userId, page, data) => { pages.set(`${userId}/${page}`, data) }
export const forget = (userId, page) => { pages.delete(`${userId}/${page}`) }
export const forgetAll = () => pages.clear()
