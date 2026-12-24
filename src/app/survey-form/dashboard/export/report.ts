import ExcelJS from 'exceljs';
import pdfMake from 'pdfmake';
import type { Content } from 'pdfmake/interfaces';
import { fields } from '../../questions';
import type { Entry } from '../data';
import { metrics, cells } from '../metrics';
import path from 'node:path';

const columns = [
  'Full name',
  'Respondent type',
  'Institution',
  'Department',
  'Year',
  'City',
  'WhatsApp',
  'Games',
  'Gamer profile',
  'Tournament experience',
  'LAN interest',
  'LAN games',
  'Team',
  'Travel',
  'Motivations',
  'Community roles',
  'WhatsApp consent',
  'Suggestions',
];
type Table = (string | number)[][];
function summary(rows: Entry[]) {
  const { stats, groups, games, n } = metrics(rows);
  const tables: Record<string, Table> = {};
  for (const [name, values] of Object.entries({ Overview: stats, ...groups })) {
    tables[name] = [
      ['Category', 'Count', '% of responses'],
      ...values.map(([k, v]) => [k, v, n ? v / n : 0]),
    ];
  }
  tables['LAN games'] = [
    ['Game', 'PU', 'External', 'Total'],
    ...games.map((row) => [...row]),
  ];
  return tables;
}
export async function excel(rows: Entry[], personal: boolean) {
  const book = new ExcelJS.Workbook();
  const tables = summary(rows);
  if (personal)
    tables['Private responses'] = [
      ['ID', 'Submitted UTC', ...columns],
      ...rows.map((r) => [r.id, r.created_at, ...cells(r)]),
    ];
  for (const [name, table] of Object.entries(tables)) {
    const sheet = book.addWorksheet(name, {
      views: [
        {
          state: 'frozen',
          ySplit: 1,
          xSplit: name === 'Private responses' ? 3 : 1,
        },
      ],
    });
    sheet.addRows(table);
    sheet.autoFilter = {
      from: { row: 1, column: 1 },
      to: { row: table.length, column: table[0].length },
    };
    sheet.columns.forEach((col, i) => {
      col.width =
        name === 'Private responses'
          ? i === 0
            ? 10
            : i === 19
              ? 65
              : 32
          : i === 0
            ? 52
            : 21;
    });
    if (table[0][2] === '% of responses') sheet.getColumn(3).numFmt = '0.0%';
    sheet.eachRow((row, i) => {
      row.height = i === 1 ? 32 : 36;
      row.eachCell((cell) => {
        cell.alignment = { vertical: 'middle', wrapText: true };
        cell.font = {
          name: 'Calibri',
          size: 11,
          bold: i === 1,
          color: { argb: i === 1 ? 'FFFFFFFF' : 'FF201C1E' },
        };
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: {
            argb: i === 1 ? 'FF201C1E' : i % 2 ? 'FFFFFFFF' : 'FFFFECFA',
          },
        };
        if (i > 1 && typeof cell.value === 'string')
          row.height = Math.min(
            405,
            Math.max(
              row.height || 0,
              16 *
                cell.value
                  .split('\n')
                  .reduce(
                    (n, line) =>
                      n +
                      Math.max(
                        1,
                        Math.ceil(
                          line.length /
                            ((cell.fullAddress.col === 20 ? 65 : 30) * 0.85),
                        ),
                      ),
                    0,
                  ),
            ),
          );
      });
    });
  }
  return new Uint8Array(await book.xlsx.writeBuffer());
}
export async function pdf(rows: Entry[], personal: boolean) {
  const font = (face: string) =>
    path.join(
      process.cwd(),
      'node_modules/pdfmake/fonts/Roboto/Roboto-' + face + '.ttf',
    );
  pdfMake.setUrlAccessPolicy(() => false);
  pdfMake.setLocalAccessPolicy((file) =>
    [
      font('Regular'),
      font('Medium'),
      font('Italic'),
      font('MediumItalic'),
    ].includes(file),
  );
  pdfMake.addFonts({
    Roboto: {
      normal: font('Regular'),
      bold: font('Medium'),
      italics: font('Italic'),
      bolditalics: font('MediumItalic'),
    },
  });
  const content: Content[] = [
    {
      text: 'GAMING CULTURE & ESPORTS   /   2027',
      color: '#a31c75',
      bold: true,
    },
    {
      text: personal ? 'Private responses' : 'Survey analytics',
      fontSize: 24,
      bold: true,
      margin: [0, 8, 0, 8],
    },
    {
      text:
        rows.length +
        ' submissions   •   ' +
        new Date().toISOString().slice(0, 10),
      margin: [0, 0, 0, 14],
    },
  ];
  if (personal) {
    rows.forEach((r, index) => {
      content.push({
        text: 'Response #' + r.id + '   /   ' + r.created_at,
        margin: [0, 0, 0, 10],
        bold: true,
        pageBreak: index ? 'before' : undefined,
      });
      const values = cells(r);
      content.push({
        layout: 'lightHorizontalLines',
        table: {
          widths: [170, '*'],
          body: fields.map(([, question], i) => [
            { text: i + 1 + '. ' + question, bold: true },
            { text: values[i] || '—' },
          ]),
        },
      });
    });
  } else {
    for (const [name, table] of Object.entries(summary(rows))) {
      content.push({
        text: name,
        bold: true,
        fontSize: 15,
        margin: [0, 14, 0, 6],
      });
      content.push({
        layout: 'lightHorizontalLines',
        table: {
          headerRows: 1,
          widths: table[0].length === 3 ? ['*', 72, 95] : ['*', 70, 70, 70],
          body: table.map((row, i) =>
            row.map((v, j) => ({
              text:
                i && j === 2 && table[0][2] === '% of responses'
                  ? (Number(v) * 100).toFixed(1) + '%'
                  : String(v),
              bold: i === 0,
              fillColor: i === 0 ? '#ffdbf6' : undefined,
              alignment: j ? 'right' : 'left',
            })),
          ),
        },
      });
    }
  }
  const buffer = await pdfMake
    .createPdf({
      content,
      defaultStyle: { fontSize: 10, lineHeight: 1.18 },
      footer: (i, n) => ({
        text: (personal ? 'Confidential   /   ' : '') + i + ' of ' + n,
        alignment: 'right',
        margin: [0, 8, 40, 0],
        fontSize: 9,
      }),
    })
    .getBuffer();
  return new Uint8Array(buffer);
}
