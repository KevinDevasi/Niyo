const MAX_BYTES = 2 * 1024 * 1024;
const TARGET_WIDTH = 800;
const TARGET_HEIGHT = 1200;

const fileInput = document.querySelector('#fileInput');
const dropZone = document.querySelector('#dropZone');
const status = document.querySelector('#status');
const result = document.querySelector('#result');
const preview = document.querySelector('#preview');
const resultName = document.querySelector('#resultName');
const dimensions = document.querySelector('#dimensions');
const fileSize = document.querySelector('#fileSize');
const downloadButton = document.querySelector('#downloadButton');
const resetButton = document.querySelector('#resetButton');

fileInput.addEventListener('change', () => fileInput.files[0] && processPhoto(fileInput.files[0]));
['dragenter', 'dragover'].forEach(eventName => dropZone.addEventListener(eventName, event => {
  event.preventDefault(); dropZone.classList.add('dragging');
}));
['dragleave', 'drop'].forEach(eventName => dropZone.addEventListener(eventName, event => {
  event.preventDefault(); dropZone.classList.remove('dragging');
}));
dropZone.addEventListener('drop', event => event.dataTransfer.files[0] && processPhoto(event.dataTransfer.files[0]));
resetButton.addEventListener('click', reset);

function setStatus(message, type = '') {
  status.textContent = message;
  status.className = `status ${type}`;
}

async function processPhoto(file) {
  reset(false);
  if (!file.type.startsWith('image/') && !/\.(heic|heif)$/i.test(file.name)) {
    setStatus('Please choose an image file.', 'error'); return;
  }
  setStatus(`Processing ${file.name}…`);
  try {
    const image = await decodeImage(file);
    const blob = await createCompressedPortrait(image);
    const url = URL.createObjectURL(blob);
    preview.src = url;
    resultName.textContent = outputName(file.name);
    dimensions.textContent = `${TARGET_WIDTH} × ${TARGET_HEIGHT}px`;
    fileSize.textContent = formatBytes(blob.size);
    downloadButton.href = url;
    downloadButton.download = outputName(file.name);
    result.classList.remove('hidden');
    setStatus(`Done — ${formatBytes(blob.size)} file created.`, 'success');
  } catch (error) {
    setStatus(error.message || 'This image could not be processed in this browser.', 'error');
  }
}

async function decodeImage(file) {
  const isHeic = /image\/hei[cf]|\.(heic|heif)$/i.test(file.type || file.name);
  if (isHeic) {
    throw new Error('HEIC is detected. For production, convert HEIC to JPEG on the server or with a bundled HEIC decoder before processing.');
  }
  return new Promise((resolve, reject) => {
    const image = new Image();
    const url = URL.createObjectURL(file);
    image.onload = () => { URL.revokeObjectURL(url); resolve(image); };
    image.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not read this image.')); };
    image.src = url;
  });
}

async function createCompressedPortrait(image) {
  const canvas = document.createElement('canvas');
  canvas.width = TARGET_WIDTH; canvas.height = TARGET_HEIGHT;
  const context = canvas.getContext('2d', { alpha: false });
  context.fillStyle = '#fff'; context.fillRect(0, 0, canvas.width, canvas.height);
  const sourceRatio = image.width / image.height;
  const targetRatio = TARGET_WIDTH / TARGET_HEIGHT;
  let sourceWidth = image.width, sourceHeight = image.height, sourceX = 0, sourceY = 0;
  if (sourceRatio > targetRatio) {
    sourceWidth = image.height * targetRatio; sourceX = (image.width - sourceWidth) / 2;
  } else {
    sourceHeight = image.width / targetRatio; sourceY = (image.height - sourceHeight) / 2;
  }
  context.drawImage(image, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, TARGET_WIDTH, TARGET_HEIGHT);

  let quality = 0.88;
  let blob = await canvasToBlob(canvas, quality);
  while (blob.size > MAX_BYTES && quality > 0.35) {
    quality -= 0.08;
    blob = await canvasToBlob(canvas, quality);
  }
  if (blob.size > MAX_BYTES) throw new Error('The image could not be compressed below 2 MB.');
  return blob;
}

function canvasToBlob(canvas, quality) {
  return new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', quality));
}

function outputName(name) { return `${name.replace(/\.[^/.]+$/, '') || 'processed-photo'}-4x6.jpg`; }
function formatBytes(bytes) { return `${(bytes / 1024 / 1024).toFixed(2)} MB`; }
function reset(showStatus = true) {
  if (downloadButton.href) URL.revokeObjectURL(downloadButton.href);
  result.classList.add('hidden'); preview.removeAttribute('src'); fileInput.value = '';
  if (showStatus) setStatus('');
}
