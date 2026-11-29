import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User as UserIcon,
  Lock,
  Trash2,
  Shield,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { Modal } from '../components/Modal';

export const SettingsPage: React.FC = () => {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();

  // Profile Form State
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [profileErr, setProfileErr] = useState<string | null>(null);
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);

  // Password Form State
  const [currentPassword, setCurrentPassword] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [passwordMsg, setPasswordMsg] = useState<string | null>(null);
  const [passwordErr, setPasswordErr] = useState<string | null>(null);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  // Account Deletion Modal
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    setProfileErr(null);
    setIsUpdatingProfile(true);

    try {
      const res = await api.put<{ message: string; user: { name: string; email: string } }>(
        '/profile',
        { name, email }
      );
      updateUser(res.user);
      setProfileMsg('Profil mis à jour avec succès.');
    } catch (err: any) {
      setProfileErr(err.message || 'Impossible de mettre à jour le profil.');
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMsg(null);
    setPasswordErr(null);

    if (password !== passwordConfirmation) {
      setPasswordErr('Les nouveaux mots de passe ne correspondent pas.');
      return;
    }

    if (password.length < 8) {
      setPasswordErr('Le mot de passe doit comporter au moins 8 caractères.');
      return;
    }

    setIsUpdatingPassword(true);
    try {
      const res = await api.put<{ message: string }>('/password', {
        current_password: currentPassword,
        password,
        password_confirmation: passwordConfirmation,
      });
      setPasswordMsg(res.message);
      setCurrentPassword('');
      setPassword('');
      setPasswordConfirmation('');
    } catch (err: any) {
      setPasswordErr(err.message || 'Erreur lors de la modification du mot de passe.');
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const handleDeleteAccount = async () => {
    setIsDeletingAccount(true);
    try {
      await api.delete('/account');
      await logout();
      navigate('/login');
    } catch (err: any) {
      alert(err.message || 'Erreur lors de la suppression du compte.');
    } finally {
      setIsDeletingAccount(false);
      setShowDeleteModal(false);
    }
  };

  return (
    <div className="p-6 sm:p-8 max-w-5xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Paramètres du Compte
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Gérez vos informations de profil, vos identifiants et consultez nos engagements de confidentialité.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        
        {/* Profile Info Form */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-5">
          <div className="flex items-center space-x-2.5 pb-2 border-b border-slate-100">
            <UserIcon className="w-5 h-5 text-brand-600" />
            <h3 className="text-base font-bold text-slate-900">Informations Personnelles</h3>
          </div>

          {profileMsg && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center space-x-2 text-xs text-emerald-800">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{profileMsg}</span>
            </div>
          )}

          {profileErr && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center space-x-2 text-xs text-rose-800">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{profileErr}</span>
            </div>
          )}

          <form onSubmit={handleUpdateProfile} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nom complet
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-brand-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Adresse email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-brand-500"
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isUpdatingProfile}
                className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold text-white bg-brand-600 hover:bg-brand-700 transition-all disabled:opacity-50"
              >
                {isUpdatingProfile ? 'Enregistrement...' : 'Enregistrer les modifications'}
              </button>
            </div>
          </form>
        </div>

        {/* Change Password Form */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-5">
          <div className="flex items-center space-x-2.5 pb-2 border-b border-slate-100">
            <Lock className="w-5 h-5 text-indigo-600" />
            <h3 className="text-base font-bold text-slate-900">Modifier le Mot de Passe</h3>
          </div>

          {passwordMsg && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center space-x-2 text-xs text-emerald-800">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{passwordMsg}</span>
            </div>
          )}

          {passwordErr && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center space-x-2 text-xs text-rose-800">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{passwordErr}</span>
            </div>
          )}

          <form onSubmit={handleChangePassword} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Mot de passe actuel
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-brand-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nouveau mot de passe (8 caractères min.)
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-brand-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Confirmer le nouveau mot de passe
              </label>
              <input
                type="password"
                required
                value={passwordConfirmation}
                onChange={(e) => setPasswordConfirmation(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-brand-500"
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isUpdatingPassword}
                className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 transition-all disabled:opacity-50"
              >
                {isUpdatingPassword ? 'Mise à jour...' : 'Changer mon mot de passe'}
              </button>
            </div>
          </form>
        </div>

      </div>

      {/* Privacy Information & Danger Zone */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4">
        
        {/* Privacy Info Card */}
        <div className="bg-slate-50 rounded-3xl p-6 sm:p-8 border border-slate-200/80 space-y-4">
          <div className="flex items-center space-x-2 text-slate-900 font-bold text-sm">
            <Shield className="w-4 h-4 text-emerald-600" />
            <span>Confidentialité & Données Personnelles</span>
          </div>

          <div className="space-y-2.5 text-xs text-slate-600 leading-relaxed">
            <p>
              • <strong>Sécurité des CVs :</strong> Les fichiers importés sont stockés dans un répertoire privé et ne sont jamais rendus accessibles publiquement.
            </p>
            <p>
              • <strong>Durée de conservation :</strong> Vos analyses sont conservées tant que votre compte reste actif. Vous pouvez supprimer unitairement chaque CV et analyse depuis l'Historique.
            </p>
            <p>
              • <strong>Modèles d'IA :</strong> Le traitement est réalisé par notre microservice local interne. Vos données ne sont pas utilisées pour réentraîner des modèles publics tiers sans consentement.
            </p>
          </div>
        </div>

        {/* Danger Zone */}
        <div className="bg-rose-50/40 rounded-3xl p-6 sm:p-8 border border-rose-200/80 space-y-4">
          <div className="flex items-center space-x-2 text-rose-900 font-bold text-sm">
            <Trash2 className="w-4 h-4 text-rose-600" />
            <span>Zone de Danger</span>
          </div>

          <p className="text-xs text-rose-800 leading-relaxed">
            La suppression de votre compte effacera irréversiblement tous vos CVs stockés, l'historique complet de vos analyses et de vos résultats de matching.
          </p>

          <button
            onClick={() => setShowDeleteModal(true)}
            className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs transition-colors shadow-xs"
          >
            Supprimer mon compte définitivement
          </button>
        </div>

      </div>

      {/* Delete Account Modal */}
      <Modal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        title="Suppression définitive du compte"
      >
        <div className="space-y-4">
          <div className="flex items-start space-x-3 text-xs text-slate-600">
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <p>
              Cette action est <strong className="text-rose-700">irréversible</strong>. Tous vos fichiers et toutes les analyses associées seront immédiatement supprimés des serveurs.
            </p>
          </div>

          <div className="flex items-center justify-end space-x-3 pt-3">
            <button
              onClick={() => setShowDeleteModal(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
            >
              Annuler
            </button>
            <button
              onClick={handleDeleteAccount}
              disabled={isDeletingAccount}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 transition-colors disabled:opacity-50"
            >
              {isDeletingAccount ? 'Suppression en cours...' : 'Confirmer la suppression'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
