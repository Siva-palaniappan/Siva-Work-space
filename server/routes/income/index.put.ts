import { updateIncome } from '../../utils/spendnest'

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const userid = String(body?.userid ?? '').trim()
  const incomeid = String(body?.incomeid ?? '').trim()
  const source = String(body?.source ?? '').trim()
  const amount = Number(body?.amount)
  const dateofincome = String(body?.dateofincome ?? '').trim()
  const description = String(body?.description ?? '').trim()

  if (!userid || !incomeid || !source) {
    throw createError({ statusCode: 400, statusMessage: 'userid, incomeid and source are required' })
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    throw createError({ statusCode: 400, statusMessage: 'amount must be a positive number' })
  }
  if (!DATE_RE.test(dateofincome)) {
    throw createError({ statusCode: 400, statusMessage: 'dateofincome must be a valid YYYY-MM-DD date' })
  }

  try {
    return await updateIncome(userid, incomeid, source, amount, dateofincome, description)
  } catch (err: any) {
    if (err.message === 'INCOME_NOT_FOUND') {
      throw createError({ statusCode: 404, statusMessage: 'Income not found' })
    }
    throw err
  }
})
