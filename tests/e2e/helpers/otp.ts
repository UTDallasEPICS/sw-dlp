import Database from 'better-sqlite3'


export async function getLatestOtp(email: string): Promise<string> {
 const dbFile = process.env.TEST_DB_FILE ?? './sqlite.db'


 // the code is written a moment after the request, so retry for up to 5 seconds
 for (let i = 0; i < 20; i++) {
   const db = new Database(dbFile, { readonly: true })
   const row = db
     .prepare(
       `SELECT value FROM verification
        WHERE identifier LIKE ?
        ORDER BY rowid DESC
        LIMIT 1`,
     )
     .get(`%${email}`) as { value: string } | undefined
   db.close()


   if (row) return row.value.split(':')[0] // Better Auth stores "123456:0" (code:attempts)
   await new Promise((r) => setTimeout(r, 250))
 }
 throw new Error(`No OTP found for ${email}`)
}
