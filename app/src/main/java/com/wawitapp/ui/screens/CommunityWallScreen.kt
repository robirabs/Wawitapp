package com.wawitapp.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Send
import androidx.compose.material.icons.filled.ChatBubbleOutline
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.FavoriteBorder
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.wawitapp.data.model.CommunityPost
import com.wawitapp.ui.theme.BabyLavender
import com.wawitapp.ui.theme.BabyLavenderDark
import com.wawitapp.ui.theme.CharcoalText
import com.wawitapp.ui.theme.CoralHeart
import com.wawitapp.ui.theme.PureWhite
import com.wawitapp.ui.theme.SecondaryGrayText
import com.wawitapp.ui.theme.SoftLavender
import com.wawitapp.ui.theme.UltraLightGray
import com.wawitapp.ui.theme.WawitappCard
import com.wawitapp.ui.theme.WawitappTextField
import com.wawitapp.ui.theme.WawitappTopBar
import com.wawitapp.viewmodel.CommunityViewModel

@Composable
fun CommunityWallScreen(
    communityViewModel: CommunityViewModel
) {
    val currentUser by communityViewModel.currentUser.collectAsState()
    val posts by communityViewModel.posts.collectAsState()
    var newAdviceText by rememberSaveable { mutableStateOf("") }

    Scaffold(
        topBar = {
            WawitappTopBar(title = "Comunidad Wawitapp")
        },
        contentWindowInsets = WindowInsets(0, 0, 0, 0),
        containerColor = UltraLightGray
    ) { innerPadding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
        ) {
            // Barra superior compacta de publicación rápida
            WawitappCard(
                containerColor = PureWhite,
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp, vertical = 10.dp)
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(10.dp)
                ) {
                    UserInitialsAvatar(
                        name = currentUser?.fullName ?: "Tú"
                    )

                    Spacer(modifier = Modifier.width(10.dp))

                    WawitappTextField(
                        value = newAdviceText,
                        onValueChange = { newAdviceText = it },
                        placeholder = "Comparte un consejo...",
                        modifier = Modifier.weight(1f),
                        trailingIcon = {
                            IconButton(
                                onClick = {
                                    if (newAdviceText.isNotBlank()) {
                                        communityViewModel.publishAdvice(newAdviceText)
                                        newAdviceText = ""
                                    }
                                }
                            ) {
                                Icon(
                                    imageVector = Icons.AutoMirrored.Filled.Send,
                                    contentDescription = "Publicar consejo",
                                    tint = BabyLavender
                                )
                            }
                        }
                    )
                }
            }

            // LazyColumn de publicaciones rápidas
            LazyColumn(
                contentPadding = PaddingValues(horizontal = 16.dp, vertical = 4.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
                modifier = Modifier.fillMaxSize()
            ) {
                items(posts, key = { it.id }) { post ->
                    CommunityPostCard(
                        post = post,
                        onLikeClick = { communityViewModel.toggleLike(post.id) },
                        onCommentClick = { communityViewModel.addQuickComment(post.id) }
                    )
                }
            }
        }
    }
}

@Composable
private fun CommunityPostCard(
    post: CommunityPost,
    onLikeClick: () -> Unit,
    onCommentClick: () -> Unit
) {
    WawitappCard(
        containerColor = PureWhite,
        modifier = Modifier.fillMaxWidth()
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(15.dp)
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                UserInitialsAvatar(name = post.authorName)
                Spacer(modifier = Modifier.width(12.dp))
                Column {
                    Text(
                        text = post.authorName,
                        style = MaterialTheme.typography.titleMedium
                    )
                    Text(
                        text = post.relativeTime,
                        style = MaterialTheme.typography.bodySmall
                    )
                }
            }

            Spacer(modifier = Modifier.height(10.dp))

            Text(
                text = post.content,
                style = MaterialTheme.typography.bodyLarge.copy(color = CharcoalText)
            )

            Spacer(modifier = Modifier.height(12.dp))

            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(24.dp)
            ) {
                // Contador de Corazones ❤️ (#FF3B30 cuando está activo)
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier
                        .clickable(onClick = onLikeClick)
                        .padding(vertical = 4.dp)
                ) {
                    Icon(
                        imageVector = if (post.isLikedByMe) Icons.Default.Favorite else Icons.Default.FavoriteBorder,
                        contentDescription = "Me gusta",
                        tint = if (post.isLikedByMe) CoralHeart else SecondaryGrayText,
                        modifier = Modifier.size(20.dp)
                    )
                    Spacer(modifier = Modifier.width(6.dp))
                    Text(
                        text = "${post.likesCount}",
                        color = if (post.isLikedByMe) CoralHeart else SecondaryGrayText,
                        fontWeight = FontWeight.SemiBold,
                        fontSize = 14.sp
                    )
                }

                // Contador de Comentarios 💬
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier
                        .clickable(onClick = onCommentClick)
                        .padding(vertical = 4.dp)
                ) {
                    Icon(
                        imageVector = Icons.Default.ChatBubbleOutline,
                        contentDescription = "Comentarios",
                        tint = SecondaryGrayText,
                        modifier = Modifier.size(19.dp)
                    )
                    Spacer(modifier = Modifier.width(6.dp))
                    Text(
                        text = "${post.commentsCount}",
                        color = SecondaryGrayText,
                        fontWeight = FontWeight.SemiBold,
                        fontSize = 14.sp
                    )
                }
            }
        }
    }
}

@Composable
fun UserInitialsAvatar(
    name: String,
    modifier: Modifier = Modifier
) {
    val initials = name.trim()
        .split(" ")
        .filter { it.isNotEmpty() }
        .take(2)
        .joinToString("") { it.first().uppercase() }
        .ifEmpty { "W" }

    Box(
        contentAlignment = Alignment.Center,
        modifier = modifier
            .size(40.dp)
            .clip(CircleShape)
            .background(SoftLavender)
    ) {
        Text(
            text = initials,
            color = BabyLavenderDark,
            fontWeight = FontWeight.Bold,
            fontSize = 14.sp
        )
    }
}
