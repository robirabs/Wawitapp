package com.wawitapp.data.model

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

data class ForumCategory(
    val id: String,
    val emoji: String,
    val title: String,
    val description: String,
    val activeTopicsCount: Int
)

@Serializable
data class ForumThread(
    val id: String,
    @SerialName("category_id") val categoryId: String,
    @SerialName("author_id") val authorId: String,
    @SerialName("author_name") val authorName: String,
    val title: String,
    val body: String,
    @SerialName("upvotes_count") val upvotesCount: Int = 0,
    @SerialName("replies_count") val repliesCount: Int = 0,
    @SerialName("is_recipe") val isRecipe: Boolean = false,
    @SerialName("created_at") val relativeTime: String = "Hace 1 hora",
    val isPinnedToProfile: Boolean = false,
    val isUpvotedByMe: Boolean = false,
    val replies: List<ForumReply> = emptyList()
)

@Serializable
data class ForumReply(
    val id: String,
    @SerialName("thread_id") val threadId: String,
    @SerialName("author_id") val authorId: String,
    @SerialName("author_name") val authorName: String,
    val content: String,
    @SerialName("upvotes_count") val upvotesCount: Int = 0,
    @SerialName("created_at") val relativeTime: String = "Hace 30 min",
    val isUpvotedByMe: Boolean = false
)
