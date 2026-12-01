import { expect, test } from '@playwright/test'
import {
  createArrangement,
  createGroup,
  createSong,
  exportArrangementLyrics,
  openArrangementEditor,
  openLibrary,
  openLyricsImportDialog,
  openSong,
  register,
  returnToArrangement,
  uniqueEmail,
} from './helpers'

/**
 * Phase 4.2 (.lrc). Development appsettings enable Lrc by default.
 * Start PostgreSQL and apply migrations first. From the repository root:
 * PowerShell, default-on run:
 *   $env:Auth__EnableTestHook='true'
 *   dotnet run --project apps/api/src/Sonivo.Api --launch-profile http
 * Bash, default-on run:
 *   Auth__EnableTestHook=true dotnet run --project apps/api/src/Sonivo.Api --launch-profile http
 * To verify the disabled gate (this scenario skips), use these settings before startup:
 *   PowerShell: $env:Auth__EnableTestHook='true'; $env:Features__Lrc='false'
 *   Bash: export Auth__EnableTestHook=true Features__Lrc=false
 * Then run the same `dotnet run` command above.
 * Then, from `e2e/`, run `npx playwright test tests/w18-lrc.spec.ts`.
 */
test.describe('W18 .lrc import, preview, offset, apply and export', () => {
  test('owner imports, previews, offsets, applies and exports', async ({ page, request }) => {
    // Development enables Lrc by default; skip this scenario only when explicitly disabled.
    const flags = await (await request.get('/api/features')).json()
    test.skip(!flags.lrc, 'Features:Lrc is off')

    const email = uniqueEmail('w18lrc')
    await register(page, email)
    await createGroup(page, `W18 ${Date.now()}`)

    await openLibrary(page)
    await createSong(page, 'LRC Song')
    await openSong(page, 'LRC Song')
    await createArrangement(page, 'Acoustic')
    await openArrangementEditor(page, 'lyrics')
    await expect(page.getByTestId('chordpro-digitizer')).toBeVisible()

    // Import is an advanced option inside the lyrics editor.
    const addLyricsDialog = await openLyricsImportDialog(page)
    await page.route('**/lyrics/lookup', async (route) => route.fulfill({
      status: 404,
      contentType: 'application/problem+json',
      body: '{}',
    }))
    await addLyricsDialog.getByRole('button', { name: 'Buscar', exact: true }).click()
    const missingResponse = page.waitForResponse(response => response.url().includes('/lyrics/lookup'))
    await addLyricsDialog.getByRole('button', { name: 'Buscar letra' }).click()
    expect((await missingResponse).status()).toBe(404)
    await expect(addLyricsDialog.getByRole('status').filter({ hasText: 'Letra sincronizada no encontrada' })).toBeVisible()
    await expect(addLyricsDialog.getByRole('alert')).toHaveCount(0)
    await addLyricsDialog.getByRole('button', { name: 'Archivo' }).click()

    // A realistic file: metadata tags, chords inside a line and a repeated mark.
    const lrcDropzone = addLyricsDialog.getByTestId('lrc-file-dropzone')
    await expect(lrcDropzone).toBeVisible()
    await lrcDropzone.locator('input[type="file"]').setInputFiles({
      name: 'practice.lrc',
      mimeType: 'text/plain',
      buffer: Buffer.from('[ti:Prueba]\n[ar:Banda]\n[00:12.00]Hola\n[00:15.50][Am]Dos\n[00:15.50]Dos otra vez'),
    })
    await expect(lrcDropzone).toContainText('practice.lrc')

    // Preview: assert the conversion the server returned.
    const [previewResponse] = await Promise.all([
      page.waitForResponse((r) => r.url().includes('/lyrics/import-lrc')),
      addLyricsDialog.getByRole('button', { name: 'Revisar importación' }).click(),
    ])
    expect(previewResponse.ok()).toBeTruthy()
    const preview = await previewResponse.json()
    expect(preview.lyrics).toBe('Hola\n[Am]Dos\nDos otra vez')
    expect(preview.markCount).toBe(3)
    expect(preview.errors).toEqual([])
    await expect(addLyricsDialog.getByText(/3 marcas/)).toBeVisible()

    // Offset: the UI offset is ADDED to the marks (12000 + 1000 = 13000).
    await addLyricsDialog.getByLabel('Desfase (ms)').fill('1000')
    const [offsetResponse] = await Promise.all([
      page.waitForResponse((r) => r.url().includes('/lyrics/import-lrc')),
      addLyricsDialog.getByRole('button', { name: 'Revisar importación' }).click(),
    ])
    const offsetPreview = await offsetResponse.json()
    expect(offsetPreview.chordTimingJson).toContain('"atMs":13000')

    // Applying updates the editor draft; the explicit save persists it.
    await addLyricsDialog.getByRole('button', { name: 'Añadir al borrador' }).click()
    await expect(addLyricsDialog).toBeHidden()

    const [patchResponse] = await Promise.all([
      page.waitForResponse((r) => r.url().includes('/arrangements/') && r.request().method() === 'PATCH'),
      page.getByRole('button', { name: 'Guardar cambios' }).click(),
    ])
    expect(patchResponse.ok()).toBeTruthy()
    await expect(page.getByTestId('chordpro-digitizer')).toBeVisible()
    await returnToArrangement(page)

    // The authenticated export endpoint preserves timing and Sonivo metadata.
    expect(await exportArrangementLyrics(page, 'ttml')).toContain('sonivo:version="1"')
  })
})
