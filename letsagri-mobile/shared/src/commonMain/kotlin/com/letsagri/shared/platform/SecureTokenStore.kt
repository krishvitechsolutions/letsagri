package com.letsagri.shared.platform

/**
 * Platform adapter contract for secure token storage (Keystore/EncryptedSharedPreferences on Android,
 * Keychain on iOS) and native camera/photo-picker integration.
 */
interface SecureTokenStore {
    fun saveToken(key: String, value: String)
    fun readToken(key: String): String?
    fun clearAll()
}

class InMemoryTokenStore : SecureTokenStore {
    private val map = mutableMapOf<String, String>()
    override fun saveToken(key: String, value: String) { map[key] = value }
    override fun readToken(key: String): String? = map[key]
    override fun clearAll() { map.clear() }
}
