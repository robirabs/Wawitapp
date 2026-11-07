package com.wawitapp.data.repository

import com.wawitapp.BuildConfig
import com.wawitapp.data.model.CommunityPost
import com.wawitapp.data.model.UserProfile
import io.github.jan.supabase.SupabaseClient
import io.github.jan.supabase.postgrest.from
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import java.util.UUID
import javax.inject.Inject
import javax.inject.Singleton

@Singleton
class CommunityRepository @Inject constructor(
    private val supabaseClient: SupabaseClient
) {
    private val isSupabaseActive: Boolean
        get() = !AuthRepository.FORCE_LOCAL_MODE && !BuildConfig.SUPABASE_URL.contains("placeholder-project")

    private val _posts = MutableStateFlow(initialPosts())
    val posts: StateFlow<List<CommunityPost>> = _posts.asStateFlow()

    suspend fun publishPost(user: UserProfile, content: String): Result<CommunityPost> {
        return runCatching {
            val newPost = CommunityPost(
                id = UUID.randomUUID().toString(),
                authorId = user.id,
                authorName = "${user.fullName} · ${user.manualLocation}",
                content = content.trim(),
                likesCount = 0,
                commentsCount = 0,
                relativeTime = "Hace un momento",
                isLikedByMe = false
            )
            if (isSupabaseActive) {
                supabaseClient.from("community_posts").insert(newPost)
            }
            _posts.update { listOf(newPost) + it }
            newPost
        }
    }

    fun toggleLike(postId: String) {
        _posts.update { currentList ->
            currentList.map { post ->
                if (post.id == postId) {
                    val nowLiked = !post.isLikedByMe
                    post.copy(
                        isLikedByMe = nowLiked,
                        likesCount = (post.likesCount + if (nowLiked) 1 else -1).coerceAtLeast(0)
                    )
                } else {
                    post
                }
            }
        }
    }

    fun incrementCommentCount(postId: String) {
        _posts.update { currentList ->
            currentList.map { post ->
                if (post.id == postId) {
                    post.copy(commentsCount = post.commentsCount + 1)
                } else {
                    post
                }
            }
        }
    }

    private fun initialPosts(): List<CommunityPost> = listOf(
        CommunityPost(
            id = "post-1",
            authorId = "user-laura",
            authorName = "Laura G. · Centro, Madrid",
            content = "¡Consejo para padres primerizos! Si vuestro bebé tiene cólicos por la tarde, el porteo ergonómico junto con ruido blanco suave y masajes en sentido de las agujas del reloj nos salvó las noches del segundo mes 💜.",
            likesCount = 24,
            commentsCount = 8,
            relativeTime = "Hace 2 horas",
            isLikedByMe = true
        ),
        CommunityPost(
            id = "post-2",
            authorId = "user-diego",
            authorName = "Diego y Ana · Majadahonda, Madrid",
            content = "Hemos dejado en Donaciones Cerca un lote de bodies 0-6 meses y una bañera plegable. ¡Qué alegría ver que todo sigue circulando entre familias del barrio de forma 100% gratuita!",
            likesCount = 19,
            commentsCount = 5,
            relativeTime = "Hace 4 horas",
            isLikedByMe = false
        ),
        CommunityPost(
            id = "post-3",
            authorId = "user-carmen",
            authorName = "Carmen P. (Modo Histórico · 38 m)",
            content = "Mi peque ya cumplió los 3 añitos así que pasamos a Modo Histórico. Aunque ya no solicitamos artículos, seguiremos por aquí donando toda la ropa que se le queda pequeña y compartiendo recetas BLW.",
            likesCount = 42,
            commentsCount = 12,
            relativeTime = "Ayer",
            isLikedByMe = true
        )
    )
}
