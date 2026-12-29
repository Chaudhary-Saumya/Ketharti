/**
 * Ketharti Ventures Pvt. Ltd. — Google Sheets (Excel) Enquiry Receiver
 *
 * SETUP (takes ~2 minutes, completely free, no backend server needed):
 * 1. Open https://sheets.new and create a sheet named "Ketharti Enquiries".
 * 2. Click Extensions -> Apps Script, delete the starter code, and paste this entire file.
 * 3. Click Deploy -> New deployment:
 *      - Select type: Web app
 *      - Execute as: Me
 *      - Who has access: Anyone
 *    Click Deploy, authorize access, and copy the Web App URL (ends with /exec).
 * 4. Add that URL as VITE_CONTACT_SHEET_URL in:
 *      - local `.env` file (for testing)
 *      - Vercel -> Project Settings -> Environment Variables (for production, then redeploy).
 */

const SHEET_NAME = 'Enquiries'
const NOTIFY_EMAIL = 'info@kethartiventures.com' // Set to '' to turn off email alerts.

const HEADERS = [
  'Date (IST)',
  'Name',
  'Company',
  'Email',
  'Product',
  'Quantity',
  'Destination',
  'Details',
  'Status',
]

// Prevent CSV / Excel formula injection if a user starts a field with =, +, -, or @.
function safeCell(value) {
  const s = String(value == null ? '' : value).trim().slice(0, 2000)
  return /^[=+\-@\t\r]/.test(s) ? "'" + s : s
}

function jsonOut(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON)
}

function getOrCreateSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet()
  let sheet = ss.getSheetByName(SHEET_NAME)
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME)
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS)
    const headerRange = sheet.getRange(1, 1, 1, HEADERS.length)
    headerRange
      .setBackground('#00123f')
      .setFontColor('#ecca74')
      .setFontWeight('bold')
      .setHorizontalAlignment('left')
    sheet.setFrozenRows(1)
    const widths = [165, 170, 180, 220, 180, 130, 160, 320, 110]
    widths.forEach(function (w, i) { sheet.setColumnWidth(i + 1, w) })
  }
  return sheet
}

function doPost(e) {
  const lock = LockService.getScriptLock()
  try {
    lock.waitLock(10000)

    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}'
    const data = JSON.parse(raw)

    // Silently accept and ignore spam bots that fill the hidden honeypot field.
    if (data.website) {
      return jsonOut({ ok: true })
    }

    const name = String(data.name || '').trim()
    const email = String(data.email || '').trim()
    const product = String(data.product || '').trim()
    const message = String(data.message || '').trim()

    if (!name || !email || !product || !message) {
      return jsonOut({ ok: false, error: 'Please fill all required fields.' })
    }

    const timestamp = Utilities.formatDate(
      new Date(),
      'Asia/Kolkata',
      'dd MMM yyyy, HH:mm'
    )

    const sheet = getOrCreateSheet()
    sheet.appendRow([
      timestamp,
      safeCell(name),
      safeCell(data.company || '-'),
      safeCell(email),
      safeCell(product),
      safeCell(data.quantity || '-'),
      safeCell(data.destination || '-'),
      safeCell(message),
      'New',
    ])

    if (NOTIFY_EMAIL) {
      MailApp.sendEmail({
        to: NOTIFY_EMAIL,
        replyTo: email,
        subject: 'New Website Enquiry: ' + product + ' (' + name + ')',
        body: [
          'New enquiry received on the Ketharti Ventures website:',
          '',
          'Date (IST): ' + timestamp,
          'Name: ' + name,
          'Company: ' + (data.company || '-'),
          'Email: ' + email,
          'Product: ' + product,
          'Quantity: ' + (data.quantity || '-'),
          'Destination: ' + (data.destination || '-'),
          '',
          'Details:',
          message,
          '',
          'View all enquiries: ' + SpreadsheetApp.getActiveSpreadsheet().getUrl(),
        ].join('\n'),
      })
    }

    return jsonOut({ ok: true })
  } catch (err) {
    return jsonOut({ ok: false, error: 'Could not save enquiry.' })
  } finally {
    lock.releaseLock()
  }
}

function doGet() {
  return jsonOut({ ok: true, service: 'Ketharti Enquiries Receiver' })
}
