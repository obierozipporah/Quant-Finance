'use client'

import { signOut } from 'utils/auth-actions'

export default function LogoutButton() {
  return (
    <button
      onClick={() => signOut()}
      className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded text-sm"
    >
      Sign Out
    </button>
  )
}