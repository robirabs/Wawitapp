package com.wawitapp.data.repository

import com.wawitapp.BuildConfig
import com.wawitapp.data.model.CommunityComment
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
                isLikedByMe = false,
                comments = emptyList()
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

    fun addComment(user: UserProfile?, postId: String, commentText: String) {
        val trimmed = commentText.trim()
        if (trimmed.isEmpty()) return

        val authorDisplay = if (user != null) {
            "${user.fullName} · ${user.manualLocation}"
        } else {
            "Mamá/Papá Wawitapp"
        }

        val newComment = CommunityComment(
            id = UUID.randomUUID().toString(),
            postId = postId,
            authorName = authorDisplay,
            content = trimmed,
            relativeTime = "Ahora mismo"
        )

        _posts.update { currentList ->
            currentList.map { post ->
                if (post.id == postId) {
                    val updatedComments = post.comments + newComment
                    post.copy(
                        comments = updatedComments,
                        commentsCount = updatedComments.size
                    )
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
            commentsCount = 2,
            relativeTime = "Hace 2 horas",
            isLikedByMe = true,
            comments = listOf(
                CommunityComment(
                    id = "c-1",
                    postId = "post-1",
                    authorName = "Carlos M. · Chamberí, Madrid",
                    content = "¡Totalmente cierto! A nosotros el fular elástico por las tardes nos cambió la vida.",
                    relativeTime = "Hace 1 hora"
                ),
                CommunityComment(
                    id = "c-2",
                    postId = "post-1",
                    authorName = "Elena R. · Majadahonda, Madrid",
                    content = "Gracias por compartirlo Laura, lo probaremos esta misma noche con nuestro peque.",
                    relativeTime = "Hace 35 min"
                )
            )
        ),
        CommunityPost(
            id = "post-2",
            authorId = "user-diego",
            authorName = "Diego y Ana · Majadahonda, Madrid",
            content = "Hemos dejado en Donaciones Cerca un lote de bodies 0-6 meses y una bañera plegable. ¡Qué alegría ver que todo sigue circulando entre familias del barrio de forma 100% gratuita!",
            likesCount = 19,
            commentsCount = 1,
            relativeTime = "Hace 4 horas",
            isLikedByMe = false,
            comments = listOf(
                CommunityComment(
                    id = "c-3",
                    postId = "post-2",
                    authorName = "Marta V. · Retiro, Madrid",
                    content = "¡Qué detallazo chicos! Así nos ayudamos entre todas las familias.",
                    relativeTime = "Hace 2 horas"
                )
            )
        ),
        CommunityPost(
            id = "post-3",
            authorId = "user-carmen",
            authorName = "Carmen P. (Modo Histórico · 38 m)",
            content = "Mi peque ya cumplió los 3 añitos así que pasamos a Modo Histórico. Aunque ya no solicitamos artículos, seguiremos por aquí donando toda la ropa que se le queda pequeña y compartiendo recetas BLW.",
            likesCount = 42,
            commentsCount = 1,
            relativeTime = "Ayer",
            isLikedByMe = true,
            comments = listOf(
                CommunityComment(
                    id = "c-4",
                    postId = "post-3",
                    authorName = "Lucía F. · Centro, Madrid",
                    content = "¡Felicidades por esos 3 añitos Carmen! Tus recetas en los foros son nuestras favoritas.",
                    relativeTime = "Ayer"
                )
            )
        )
    )
}
