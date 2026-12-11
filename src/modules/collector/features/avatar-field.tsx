import { useState } from 'react'
import type { ImageRef } from '@/contracts/http'
import { isApiError } from '@/shared/http'
import { useAnnounce } from '@/shared/a11y'
import { Button } from '@/shared/ui/button'
import { Label } from '@/shared/ui/label'
import { useUploadAvatar } from '../mutations'

const ACCEPTED = ['image/png', 'image/jpeg', 'image/webp'] as const
const MAX_BYTES = 1_048_576

/** Reads a chosen image as a data URL. Type and size are checked here, before anything is sent. */
function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}

export function AvatarField({ avatar, name }: { avatar: ImageRef | null; name: string }) {
  const upload = useUploadAvatar()
  const announce = useAnnounce()
  const [dataUrl, setDataUrl] = useState<string | null>(null)
  const [localError, setLocalError] = useState<string | null>(null)

  const onFile = async (file: File | undefined) => {
    setLocalError(null)
    setDataUrl(null)
    if (!file) return
    if (!(ACCEPTED as ReadonlyArray<string>).includes(file.type)) {
      setLocalError('Use a PNG, JPEG or WebP image')
      return
    }
    if (file.size > MAX_BYTES) {
      setLocalError('Use an image of 1 MB or smaller')
      return
    }
    setDataUrl(await readAsDataUrl(file))
  }

  const save = () => {
    if (!dataUrl) return
    upload.mutate(dataUrl, {
      onSuccess: () => {
        setDataUrl(null)
        announce('Avatar updated')
      },
    })
  }

  const serverError =
    upload.error && isApiError(upload.error) ? upload.error.fieldErrors?.dataUrl?.[0] : undefined
  const message =
    localError ?? serverError ?? (upload.error ? 'Could not upload the avatar. Try again.' : null)
  const shown = dataUrl ?? avatar?.src ?? null

  return (
    <section aria-labelledby="avatar-heading" className="flex max-w-xl flex-col gap-4">
      <h2 id="avatar-heading" className="font-semibold">
        Avatar
      </h2>
      <div className="flex items-center gap-4">
        {shown ? (
          <img src={shown} alt={`${name} avatar`} className="size-20 rounded-full object-cover" />
        ) : (
          <span
            aria-hidden
            className="flex size-20 items-center justify-center rounded-full bg-muted text-xl font-semibold"
          >
            {name.slice(0, 1).toUpperCase()}
          </span>
        )}
        <div className="flex flex-col gap-2">
          <Label htmlFor="avatar-file">Choose an image</Label>
          <input
            id="avatar-file"
            type="file"
            accept={ACCEPTED.join(',')}
            className="text-sm file:mr-3 file:rounded-md file:border file:px-3 file:py-1.5"
            onChange={(event) => void onFile(event.target.files?.[0])}
          />
          <p className="text-xs text-muted-foreground">PNG, JPEG or WebP, up to 1 MB.</p>
        </div>
      </div>
      {message && (
        <p role="alert" className="text-sm text-destructive">
          {message}
        </p>
      )}
      <div>
        <Button type="button" disabled={!dataUrl || upload.isPending} onClick={save}>
          {upload.isPending ? 'Uploading…' : 'Save avatar'}
        </Button>
      </div>
    </section>
  )
}
