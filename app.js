'use strict'

const messages = {
  ar: {
    title: 'مدقّق التصميم', intro: 'افحص أبعاد التصميم وحجم الملف قبل التسليم.',
    settings: 'مواصفات التسليم', preset: 'المقاس المطلوب',
    story: 'ستوري · 1080 × 1920', portrait: 'منشور عمودي · 1080 × 1350',
    square: 'منشور مربّع · 1080 × 1080', custom: 'مقاس مخصص',
    width: 'العرض بالبكسل', height: 'الارتفاع بالبكسل', limit: 'الحد الأقصى لحجم الملف (MB)',
    check: 'فحص الصورة', choose: 'اختر صورة PNG أو JPG', drop: 'أو اسحب الصورة إلى هنا',
    privacy: 'تُفحص الصورة في متصفحك وتبقى على جهازك.',
    empty: 'ستظهر نتيجة الفحص هنا.', loading: 'جارٍ فحص الصورة…',
    invalid: 'استخدم صورة PNG أو JPG صالحة.', settingsError: 'أدخل أبعادًا صحيحة وحدًا صالحًا لحجم الملف.',
    pass: 'مطابق', fail: 'يحتاج تعديل', dimensions: 'الأبعاد', size: 'حجم الملف', target: 'المطلوب'
  },
  en: {
    title: 'Design Preflight', intro: 'Check image dimensions and file size before delivery.',
    settings: 'Delivery requirements', preset: 'Target dimensions',
    story: 'Story · 1080 × 1920', portrait: 'Portrait post · 1080 × 1350',
    square: 'Square post · 1080 × 1080', custom: 'Custom dimensions',
    width: 'Width in pixels', height: 'Height in pixels', limit: 'Maximum file size (MB)',
    check: 'Image check', choose: 'Choose a PNG or JPG image', drop: 'Or drag your image here',
    privacy: 'Images are checked in your browser and stay on your device.',
    empty: 'Your results will appear here.', loading: 'Checking image…',
    invalid: 'Choose a valid PNG or JPG image.', settingsError: 'Enter valid dimensions and a valid file size limit.',
    pass: 'Pass', fail: 'Needs adjustment', dimensions: 'Dimensions', size: 'File size', target: 'Target'
  }
}

const element = id => document.getElementById(id)
const result = element('result')
const preview = element('preview')
let language = 'ar'
let imageDetails = null
let status = 'empty'
let previewUrl
let selection = 0

function render() {
  const labels = messages[language]
  element('custom').hidden = element('preset').value !== 'custom'
  result.replaceChildren()
  if (!imageDetails) {
    result.textContent = labels[status]
    return
  }

  const [width, height] = element('custom').hidden
    ? element('preset').value.split(',').map(Number)
    : [element('width').valueAsNumber, element('height').valueAsNumber]
  const limit = element('limit').valueAsNumber
  if (![width, height].every(value => Number.isSafeInteger(value) && value > 0) ||
      !element('limit').validity.valid || !Number.isFinite(limit)) {
    result.textContent = labels.settingsError
    return
  }

  const formatSize = bytes => new Intl.NumberFormat(language, { maximumFractionDigits: 6 }).format(bytes / 1e6)
  const name = document.createElement('strong')
  name.dir = 'auto'
  name.textContent = imageDetails.name
  const list = document.createElement('ul')
  const checks = [
    [imageDetails.width === width && imageDetails.height === height,
      labels.dimensions, imageDetails.width + ' × ' + imageDetails.height + ' px', width + ' × ' + height + ' px'],
    [imageDetails.size <= Math.round(limit * 1e6),
      labels.size, formatSize(imageDetails.size) + ' MB', '≤ ' + formatSize(limit * 1e6) + ' MB']
  ]
  for (const [passed, label, actual, target] of checks) {
    const item = document.createElement('li')
    item.className = passed ? 'pass' : 'fail'
    item.textContent = label + ' · ' + actual + ' · ' + labels.target + ' ' + target + ' · ' + labels[passed ? 'pass' : 'fail']
    list.append(item)
  }
  result.append(name, list)
}

function translate() {
  document.documentElement.lang = language
  document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr'
  const toggle = element('language')
  toggle.lang = language === 'ar' ? 'en' : 'ar'
  toggle.textContent = language === 'ar' ? 'English' : 'العربية'
  for (const node of document.querySelectorAll('[data-text]')) {
    node.textContent = messages[language][node.dataset.text]
  }
  render()
}

async function inspect(file) {
  if (!file) return
  const current = ++selection
  imageDetails = null
  preview.hidden = true
  preview.removeAttribute('src')
  if (previewUrl) URL.revokeObjectURL(previewUrl)
  previewUrl = undefined
  status = 'loading'
  render()

  let url
  try {
    const signature = [...new Uint8Array(await file.slice(0, 8).arrayBuffer())]
    const png = [137, 80, 78, 71, 13, 10, 26, 10].every((byte, index) => signature[index] === byte)
    const jpeg = signature[0] === 255 && signature[1] === 216 && signature[2] === 255
    if (!png && !jpeg) throw new Error('Unsupported image format')
    if (current !== selection) return
    url = URL.createObjectURL(new Blob([file], { type: png ? 'image/png' : 'image/jpeg' }))
    const photo = new Image()
    photo.src = url
    await photo.decode()
    if (current !== selection) return
    imageDetails = { name: file.name, width: photo.naturalWidth, height: photo.naturalHeight, size: file.size }
    previewUrl = url
    preview.src = previewUrl
    preview.hidden = false
  } catch {
    if (current === selection) status = 'invalid'
  } finally {
    if (url && url !== previewUrl) URL.revokeObjectURL(url)
    if (current === selection) render()
  }
}

element('language').addEventListener('click', () => {
  language = language === 'ar' ? 'en' : 'ar'
  translate()
})

for (const id of ['preset', 'width', 'height', 'limit']) {
  element(id).addEventListener('input', render)
}

element('file').addEventListener('change', event => {
  inspect(event.target.files[0])
  event.target.value = ''
})

const drop = element('drop')
drop.addEventListener('dragover', event => {
  event.preventDefault()
  drop.classList.add('active')
})
drop.addEventListener('dragleave', event => {
  if (!drop.contains(event.relatedTarget)) drop.classList.remove('active')
})
drop.addEventListener('drop', event => {
  event.preventDefault()
  drop.classList.remove('active')
  inspect(event.dataTransfer.files[0])
})

translate()
