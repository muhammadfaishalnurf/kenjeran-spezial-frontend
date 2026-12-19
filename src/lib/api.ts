export async function api<T = unknown>(path: string, options: RequestInit = {}): Promise<T> {
  const { headers: suppliedHeaders, ...init } = options
  const headers = new Headers(suppliedHeaders)
  headers.set('Accept', 'application/json')
  if (init.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  let response: Response
  try {
    response = await fetch(`/api${path}`, { ...init, headers, credentials: 'same-origin' })
  } catch {
    throw new Error('Tidak dapat terhubung ke server POS. Periksa koneksi backend.')
  }

  const payload = await response.json().catch(() => ({}))
  if (!response.ok) {
    const validationErrors = payload.errors ? Object.values(payload.errors).flat().join(' ') : ''
    throw new Error(validationErrors || payload.message || `Permintaan gagal (${response.status}).`)
  }
  return payload as T
}

export async function downloadFile(path: string, filename: string): Promise<void> {
  let response: Response
  try {
    response = await fetch(`/api${path}`, {
      headers: { Accept: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/json' },
      credentials: 'same-origin',
    })
  } catch {
    throw new Error('Tidak dapat terhubung ke server POS. Periksa koneksi backend.')
  }

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}))
    throw new Error(payload.message || `Permintaan gagal (${response.status}).`)
  }

  const url = URL.createObjectURL(await response.blob())
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
