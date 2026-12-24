import { registerHooks } from 'node:module';
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import ExcelJS from 'exceljs';
registerHooks({
  resolve(specifier, context, next) {
    if (
      specifier.startsWith('.') &&
      context.parentURL?.endsWith('.ts') &&
      !specifier.endsWith('.ts')
    )
      return next(specifier + '.ts', context);
    return next(specifier, context);
  },
});
const { excel, pdf } =
  await import('../src/app/survey-form/dashboard/export/report.ts');
const { metrics, detailRows } =
  await import('../src/app/survey-form/dashboard/metrics.ts');
const { options } = await import('../src/app/survey-form/questions.ts');
const rows = [
  {
    id: 1,
    full_name: 'Sample Participant',
    whatsapp: '+919876543210',
    created_at: new Date().toISOString(),
    answers: {
      status: options(1)[0],
      lan: ['BGMI'],
      city: 'Pune',
      interest: options(10)[0],
      roles: ['Volunteer'],
      notes: '=SUM(A1)',
    },
  },
];
assert.equal(metrics(rows).games[0][1], 1);
const revised = {
  ...rows[0],
  answers: { status: options(1)[0], games: ['BGMI'], roles: [] },
};
assert.equal(metrics([revised]).games[0][1], 1);
assert.equal(detailRows(revised).length, 14);
assert.equal(detailRows(revised)[2].label, '3. Department / Faculty');
assert.equal(detailRows(rows[0]).length, 18);
for (const personal of [false, true]) {
  const bytes = await excel(rows, personal);
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(bytes);
  assert.equal(book.getWorksheet('Overview').getCell('B2').value, 1);
  const sheet = book.getWorksheet('Private responses');
  assert.equal(Boolean(sheet), personal);
  if (sheet) assert.equal(sheet.getCell('T2').value, '=SUM(A1)');
  const file = await pdf(rows, personal);
  assert.equal(Buffer.from(file.slice(0, 4)).toString(), '%PDF');
  if (process.env.REPORT_TEST_DIR)
    await writeFile(
      process.env.REPORT_TEST_DIR +
        '/' +
        (personal ? 'private' : 'summary') +
        '.pdf',
      file,
    );
}
for (const personal of [false, true]) await pdf([], personal);
console.log('Excel and PDF checks passed');
