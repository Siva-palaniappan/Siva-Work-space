import { addIncome } from '../../utils/spendnest'

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const userid = String(body?.userid ?? '').trim()
  const source = String(body?.source ?? '').trim()
  const amount = Number(body?.amount)
  const dateofincome = String(body?.dateofincome ?? '').trim()
  const description = String(body?.description ?? '').trim()

  if (!userid || !source) {
    throw createError({ statusCode: 400, statusMessage: 'userid and source are required' })
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    throw createError({ statusCode: 400, statusMessage: 'amount must be a positive number' })
  }
  if (!DATE_RE.test(dateofincome)) {
    throw createError({ statusCode: 400, statusMessage: 'dateofincome must be a valid YYYY-MM-DD date' })
  }

  return await addIncome(userid, source, amount, dateofincome, description)
})
