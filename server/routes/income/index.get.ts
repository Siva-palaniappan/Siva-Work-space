import { getIncome } from '../../utils/spendnest'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const userid = String(query.userid ?? '')
  const from = String(query.from ?? '')
  const to = String(query.to ?? '')

  if (!userid) {
    throw createError({ statusCode: 400, statusMessage: 'userid is required' })
  }

  const entries = await getIncome(userid, from || undefined, to || undefined)
  const total = entries.reduce((sum, e) => sum + e.amount, 0)

  return { entries, total }
})
