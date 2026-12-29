import React, { useState, useRef, useEffect } from 'react';
import { Camera, Trash2, Upload, Save } from 'lucide-react';
import { Modal } from './Modal';
import { UserAvatar } from './UserAvatar';
import { api, getApiError } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from './Toast';
import { ROLE_LABELS } from '../../utils/format';

interface ProfilePhotoModalProps {
  open: boolean;
  onClose: () => void;
  /** When set, admin updates a staff member's or patient's photo instead of own profile */
  targetUser?: {
    id: number;
    name: string;
    role: string;
    avatar_url?: string | null;
  } | null;
  /** Optional custom API endpoint (e.g. /patients/12/avatar) */
  customEndpoint?: string;
  onUpdated?: (avatarUrl: string | null) => void;
}

export const ProfilePhotoModal: React.FC<ProfilePhotoModalProps> = ({
  open,
  onClose,
  targetUser,
  customEndpoint,
  onUpdated,
}) => {
  const { user, refreshUser } = useAuth();
  const { notify } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isSelf = !customEndpoint && (!targetUser || targetUser.id === user?.id);
  const displayUser = targetUser || user;

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setSelectedFile(null);
      setPreviewUrl(null);
      setName(user?.name || '');
      setPhone(user?.phone || '');
    }
  }, [open, user]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      notify('Formats acceptés : JPG, PNG ou WebP.', 'error');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      notify('La photo ne doit pas dépasser 2 Mo.', 'error');
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleUpload = async () => {
    if (!selectedFile) return;
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('avatar', selectedFile);
      const endpoint = customEndpoint || (isSelf ? '/profile/avatar' : `/staff/${targetUser!.id}/avatar`);
      const { data } = await api.post(endpoint, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      notify(data.message || 'Photo de profil mise à jour !', 'success');
      if (isSelf) await refreshUser();
      onUpdated?.(data.avatar_url ?? null);
      setSelectedFile(null);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    } catch (err) {
      notify(getApiError(err, 'Impossible de téléverser la photo.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async () => {
    setSaving(true);
    try {
      const endpoint = customEndpoint || (isSelf ? '/profile/avatar' : `/staff/${targetUser!.id}/avatar`);
      const { data } = await api.delete(endpoint);
      notify(data.message || 'Photo supprimée.', 'info');
      if (isSelf) await refreshUser();
      onUpdated?.(null);
      setSelectedFile(null);
      setPreviewUrl(null);
    } catch (err) {
      notify(getApiError(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/profile', { name, phone });
      await refreshUser();
      notify('Informations du profil mises à jour.', 'success');
    } catch (err) {
      notify(getApiError(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  if (!displayUser) return null;

  const activeSrc = previewUrl || displayUser.avatar_url || null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isSelf ? 'Mon profil & photo' : `Photo de profil — ${displayUser.name}`}
      subtitle={`${ROLE_LABELS[displayUser.role] || displayUser.role} · JPG, PNG ou WebP (max 2 Mo)`}
      maxWidth="md"
    >
      <div className="space-y-6">
        {/* Avatar picker */}
        <div className="flex flex-col items-center gap-4">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="group relative cursor-pointer rounded-2xl focus:outline-none focus:ring-2 focus:ring-teal-500/50"
            title="Choisir une photo"
          >
            <UserAvatar name={displayUser.name} src={activeSrc} size="xl" editable />
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            className="hidden"
          />

          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="cf-btn-secondary !py-2 !px-3.5 text-xs"
            >
              <Camera className="h-3.5 w-3.5" />
              {activeSrc ? 'Changer la photo' : 'Choisir une photo'}
            </button>

            {selectedFile && (
              <button
                type="button"
                disabled={saving}
                onClick={handleUpload}
                className="cf-btn-primary !py-2 !px-3.5 text-xs"
              >
                <Upload className="h-3.5 w-3.5" />
                {saving ? 'Envoi...' : 'Enregistrer la photo'}
              </button>
            )}

            {displayUser.avatar_url && !selectedFile && (
              <button
                type="button"
                disabled={saving}
                onClick={handleRemove}
                className="cf-btn-danger !py-2 !px-3.5 text-xs"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Supprimer
              </button>
            )}
          </div>
          {selectedFile && (
            <p className="text-[11px] text-teal-600 dark:text-teal-400">
              Aperçu prêt : <strong>{selectedFile.name}</strong> ({Math.ceil(selectedFile.size / 1024)} Ko)
            </p>
          )}
        </div>

        {/* Self profile info edit */}
        {isSelf && (
          <form onSubmit={handleSaveInfo} className="border-t border-slate-200 dark:border-[#1F3560]/70 pt-5 space-y-3">
            <div>
              <label className="block text-xs font-semibold mb-1 text-slate-600 dark:text-slate-300">
                Nom complet
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="cf-input text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1 text-slate-600 dark:text-slate-300">
                Téléphone
              </label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="cf-input text-xs"
                placeholder="+221 77 000 00 00"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={onClose} className="cf-btn-secondary text-xs">
                Fermer
              </button>
              <button type="submit" disabled={saving} className="cf-btn-primary text-xs">
                <Save className="h-3.5 w-3.5" />
                Enregistrer
              </button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  );
};
