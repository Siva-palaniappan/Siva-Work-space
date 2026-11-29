import { deleteIncome } from '../../utils/spendnest'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const userid = String(query.userid ?? '')
  const incomeid = String(query.incomeid ?? '')

  if (!userid || !incomeid) {
    throw createError({ statusCode: 400, statusMessage: 'userid and incomeid are required' })
  }

  try {
    await deleteIncome(userid, incomeid)
    return { success: true }
  } catch (err: any) {
    if (err.message === 'INCOME_NOT_FOUND') {
      throw createError({ statusCode: 404, statusMessage: 'Income not found' })
    }
    throw err
  }
})
