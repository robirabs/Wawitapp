package com.wawitapp.data.model

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

@Serializable
data class CommunityComment(
    val id: String,
    @SerialName("post_id") val postId: String,
    @SerialName("author_name") val authorName: String,
    val content: String,
    @SerialName("created_at") val relativeTime: String = "Hace un momento"
)

@Serializable
data class CommunityPost(
    val id: String,
    @SerialName("author_id") val authorId: String,
    @SerialName("author_name") val authorName: String,
    @SerialName("author_avatar_url") val authorAvatarUrl: String? = null,
    val content: String,
    @SerialName("likes_count") val likesCount: Int = 0,
    @SerialName("comments_count") val commentsCount: Int = 0,
    @SerialName("created_at") val relativeTime: String = "Hace unos minutos",
    val isLikedByMe: Boolean = false,
    val comments: List<CommunityComment> = emptyList()
)
