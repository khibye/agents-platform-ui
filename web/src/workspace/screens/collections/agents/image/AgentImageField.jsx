import { ImagePlus, Images, Trash2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { AgentAvatar } from '../../../../../ui/icons/agent-avatar/AgentAvatar';
import { agentImage } from '../../../../../ui/icons/agent-avatar/source';
import { useExitValue } from '../../../../../ui/motion/use-exit-value';

async function thumbnail(file) {
  if (!file || file.size > 5 * 1024 * 1024 ||
      !['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) throw new Error('Invalid image');
  const image = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 96;
    canvas.height = 96;
    const size = Math.min(image.width, image.height);
    canvas.getContext('2d').drawImage(image, (image.width - size) / 2, (image.height - size) / 2,
      size, size, 0, 0, 96, 96);
    const result = agentImage(canvas.toDataURL('image/webp', 0.85));
    if (!result) throw new Error('Invalid thumbnail');
    return result;
  } finally {
    image.close();
  }
}

export function AgentImageField({ image, setImage, setBusy, t }) {
  const [invalid, setInvalid] = useState(false);
  const sequence = useRef(0);
  const input = useRef(null);
  const chooseButton = useRef(null);
  const preview = useRef(null);
  const error = useRef(null);
  const visibleImage = useExitValue(image || null, preview);
  const visibleError = useExitValue(invalid || null, error);

  async function choose(event) {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    const ticket = ++sequence.current;
    setInvalid(false);
    setBusy(true);
    try {
      const result = await thumbnail(file);
      if (sequence.current === ticket) setImage(result);
    } catch {
      if (sequence.current === ticket) setInvalid(true);
    } finally {
      if (sequence.current === ticket) setBusy(false);
    }
  }

  function clear() {
    sequence.current += 1;
    setInvalid(false);
    setBusy(false);
    setImage('');
    chooseButton.current?.focus({ preventScroll: true });
  }

  const chooseLabel = t(image ? 'replaceImage' : 'addImage');
  const removeLabel = t('removeImage');

  return (
    <div className="agentImageField" data-has-logo={Boolean(image)}>
      <div className="agentLogoPreview" ref={preview} aria-hidden="true">
        {visibleImage && <AgentAvatar key={visibleImage} image={visibleImage} fallback={null} />}
      </div>
      <span>{t('image')}</span>
      <div className="agentLogoActions">
        <input ref={input} type="file" hidden aria-label={t('image')}
          onChange={choose} accept="image/png,image/jpeg,image/webp" />
        <button ref={chooseButton} className="ico agentLogoChoose" type="button" aria-label={chooseLabel} data-hint={chooseLabel}
          onClick={() => input.current?.click()}>
          <ImagePlus aria-hidden="true" />
          <Images aria-hidden="true" />
        </button>
        <button className="ico agentLogoRemove" type="button" aria-label={removeLabel} data-hint={removeLabel}
          inert={!image} aria-hidden={!image || undefined} onClick={clear}>
          <Trash2 aria-hidden="true" />
        </button>
      </div>
      <div className="agentReveal agentLogoError" ref={error} data-open={invalid} aria-hidden={!invalid || undefined}>
        <div className="agentRevealClip">
          {visibleError && <p className="connectionError" role="alert">{t('imageInvalid')}</p>}
        </div>
      </div>
    </div>
  );
}
