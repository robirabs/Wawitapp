package com.wawitapp.data.repository

import com.wawitapp.data.model.ForumCategory
import com.wawitapp.data.model.ForumReply
import com.wawitapp.data.model.ForumThread
import com.wawitapp.data.model.UserProfile
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import java.util.UUID
import javax.inject.Inject
import javax.inject.Singleton

@Singleton
class ForumsRepository @Inject constructor() {

    val categories: List<ForumCategory> = listOf(
        ForumCategory(
            id = "RECETAS",
            emoji = "🍲",
            title = "Recetas y Alimentación",
            description = "Papillas, BLW y nutrición para bebés de 0 a 3 años.",
            activeTopicsCount = 48
        ),
        ForumCategory(
            id = "SUENO",
            emoji = "🌙",
            title = "Rutinas de Sueño",
            description = "Consejos para mejorar el descanso y lidiar con regresiones.",
            activeTopicsCount = 34
        ),
        ForumCategory(
            id = "ESTIMULACION",
            emoji = "🧸",
            title = "Estimulación Temprana",
            description = "Juegos para el desarrollo motriz y cognitivo.",
            activeTopicsCount = 29
        )
    )

    private val _threads = MutableStateFlow(initialThreads())
    val threads: StateFlow<List<ForumThread>> = _threads.asStateFlow()

    fun createThread(
        user: UserProfile,
        categoryId: String,
        title: String,
        body: String,
        isRecipe: Boolean
    ) {
        val newThread = ForumThread(
            id = UUID.randomUUID().toString(),
            categoryId = categoryId,
            authorId = user.id,
            authorName = user.fullName,
            title = title.trim(),
            body = body.trim(),
            upvotesCount = 1,
            repliesCount = 0,
            isRecipe = isRecipe || categoryId == "RECETAS",
            relativeTime = "Hace un momento",
            isPinnedToProfile = false,
            isUpvotedByMe = true
        )
        _threads.update { listOf(newThread) + it }
    }

    fun toggleThreadUpvote(threadId: String) {
        _threads.update { list ->
            list.map { thread ->
                if (thread.id == threadId) {
                    val upvoted = !thread.isUpvotedByMe
                    thread.copy(
                        isUpvotedByMe = upvoted,
                        upvotesCount = (thread.upvotesCount + if (upvoted) 1 else -1).coerceAtLeast(0)
                    )
                } else {
                    thread
                }
            }
        }
    }

    fun togglePinRecipe(threadId: String) {
        _threads.update { list ->
            list.map { thread ->
                if (thread.id == threadId) {
                    thread.copy(isPinnedToProfile = !thread.isPinnedToProfile)
                } else {
                    thread
                }
            }
        }
    }

    fun addReply(user: UserProfile, threadId: String, content: String) {
        val reply = ForumReply(
            id = UUID.randomUUID().toString(),
            threadId = threadId,
            authorId = user.id,
            authorName = user.fullName,
            content = content.trim(),
            upvotesCount = 1,
            relativeTime = "Ahora mismo",
            isUpvotedByMe = true
        )
        _threads.update { list ->
            list.map { thread ->
                if (thread.id == threadId) {
                    thread.copy(
                        repliesCount = thread.repliesCount + 1,
                        replies = thread.replies + reply
                    )
                } else {
                    thread
                }
            }
        }
    }

    fun toggleReplyUpvote(threadId: String, replyId: String) {
        _threads.update { list ->
            list.map { thread ->
                if (thread.id == threadId) {
                    thread.copy(
                        replies = thread.replies.map { reply ->
                            if (reply.id == replyId) {
                                val upvoted = !reply.isUpvotedByMe
                                reply.copy(
                                    isUpvotedByMe = upvoted,
                                    upvotesCount = (reply.upvotesCount + if (upvoted) 1 else -1).coerceAtLeast(0)
                                )
                            } else {
                                reply
                            }
                        }
                    )
                } else {
                    thread
                }
            }
        }
    }

    private fun initialThreads(): List<ForumThread> = listOf(
        ForumThread(
            id = "thread-1",
            categoryId = "RECETAS",
            authorId = "u-1",
            authorName = "Lucía F.",
            title = "Tortitas de avena y plátano sin azúcar (BLW +6 meses)",
            body = "Ingredientes: 1 plátano maduro machacado, 2 cucharadas de harina de avena, 1 chorrito de leche materna o de fórmula y una pizca de canela Ceylán. Vuelta y vuelta en sartén antiadherente. ¡Se deshacen en la boca!",
            upvotesCount = 38,
            repliesCount = 2,
            isRecipe = true,
            relativeTime = "Hace 3 horas",
            isPinnedToProfile = true,
            isUpvotedByMe = true,
            replies = listOf(
                ForumReply(
                    id = "rep-1",
                    threadId = "thread-1",
                    authorId = "u-2",
                    authorName = "Marcos D.",
                    content = "¡Las probamos hoy para desayunar y le encantaron! Además se pueden congelar separadas con papel vegetal.",
                    upvotesCount = 14,
                    relativeTime = "Hace 2 horas",
                    isUpvotedByMe = true
                ),
                ForumReply(
                    id = "rep-2",
                    threadId = "thread-1",
                    authorId = "u-3",
                    authorName = "Sara G.",
                    content = "Yo le añado media cucharadita de crema de cacahuete 100% tras haber introducido los frutos secos molidos.",
                    upvotesCount = 9,
                    relativeTime = "Hace 1 hora",
                    isUpvotedByMe = false
                )
            )
        ),
        ForumThread(
            id = "thread-2",
            categoryId = "RECETAS",
            authorId = "u-4",
            authorName = "Elena R.",
            title = "Crema suave de calabaza, lenteja roja y AOVE (+7 meses)",
            body = "La lenteja roja pelada se digiere genial y aporta muchísimo hierro. Recomendable acompañar con un poquito de fruta rica en vitamina C de postre.",
            upvotesCount = 27,
            repliesCount = 1,
            isRecipe = true,
            relativeTime = "Ayer",
            isPinnedToProfile = false,
            isUpvotedByMe = false,
            replies = listOf(
                ForumReply(
                    id = "rep-3",
                    threadId = "thread-2",
                    authorId = "u-5",
                    authorName = "Paula M.",
                    content = "Receta fijada en mi perfil, muchas gracias por el consejo de la lenteja pelada.",
                    upvotesCount = 6,
                    relativeTime = "Hace 10 horas"
                )
            )
        ),
        ForumThread(
            id = "thread-3",
            categoryId = "SUENO",
            authorId = "u-6",
            authorName = "Javier L.",
            title = "Cómo sobrevivimos a la regresión de sueño de los 4 meses",
            body = "Adelantar la hora del baño a las 19:30, bajar las luces de casa media hora antes y vigilar las ventanas de sueño de 90-120 minutos redujo los despertares a la mitad.",
            upvotesCount = 45,
            repliesCount = 1,
            isRecipe = false,
            relativeTime = "Hace 6 horas",
            replies = listOf(
                ForumReply(
                    id = "rep-4",
                    threadId = "thread-3",
                    authorId = "u-7",
                    authorName = "Natalia C.",
                    content = "¡Totalmente de acuerdo! Controlar el sobre-cansancio vespertino fue clave para nosotros.",
                    upvotesCount = 18,
                    relativeTime = "Hace 4 horas"
                )
            )
        ),
        ForumThread(
            id = "thread-4",
            categoryId = "ESTIMULACION",
            authorId = "u-8",
            authorName = "Clara B.",
            title = "Cesto de los tesoros casero con objetos cotidianos (6-12 meses)",
            body = "Con una cuchara de palo, un colador pequeño de acero, una piña natural cerrada, un pañuelo de gasa y un cepillo suave de madera tienen entretenimiento sensorial seguro durante media hora.",
            upvotesCount = 31,
            repliesCount = 0,
            isRecipe = false,
            relativeTime = "Hace 2 días"
        )
    )
}
