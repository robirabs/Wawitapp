package com.wawitapp.ui.screens

import androidx.compose.foundation.background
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
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBackIos
import androidx.compose.material.icons.automirrored.filled.Send
import androidx.compose.material.icons.filled.Add
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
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
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.wawitapp.data.model.ChatConversation
import com.wawitapp.data.model.ChatMessage
import com.wawitapp.ui.theme.BabyLavender
import com.wawitapp.ui.theme.BabyLavenderDark
import com.wawitapp.ui.theme.CharcoalText
import com.wawitapp.ui.theme.PureWhite
import com.wawitapp.ui.theme.ReceivedBubbleGray
import com.wawitapp.ui.theme.SecondaryGrayText
import com.wawitapp.ui.theme.SoftLavender
import com.wawitapp.ui.theme.UltraLightGray
import com.wawitapp.ui.theme.WawitappCard
import com.wawitapp.ui.theme.WawitappTextField
import com.wawitapp.ui.theme.WawitappTopBar
import com.wawitapp.viewmodel.ChatViewModel

@Composable
fun ChatListScreen(
    chatViewModel: ChatViewModel,
    onOpenConversation: (ChatConversation) -> Unit
) {
    val conversations by chatViewModel.conversations.collectAsState()

    Scaffold(
        topBar = {
            WawitappTopBar(title = "Mensajes y Entregas")
        },
        contentWindowInsets = WindowInsets(0, 0, 0, 0),
        containerColor = UltraLightGray
    ) { innerPadding ->
        LazyColumn(
            contentPadding = PaddingValues(horizontal = 16.dp, vertical = 10.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
        ) {
            items(conversations, key = { it.id }) { conversation ->
                WawitappCard(
                    onClick = { onOpenConversation(conversation) },
                    containerColor = PureWhite,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(14.dp)
                    ) {
                        UserInitialsAvatar(name = conversation.contactName)
                        Spacer(modifier = Modifier.width(12.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Row(
                                horizontalArrangement = Arrangement.SpaceBetween,
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Text(
                                    text = conversation.contactName,
                                    style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold)
                                )
                                Text(
                                    text = conversation.updatedAt,
                                    style = MaterialTheme.typography.bodySmall
                                )
                            }

                            Spacer(modifier = Modifier.height(2.dp))

                            Text(
                                text = "📦 Coordinando: ${conversation.coordinatingItemTitle}",
                                color = BabyLavenderDark,
                                fontWeight = FontWeight.SemiBold,
                                fontSize = 12.sp
                            )

                            Spacer(modifier = Modifier.height(3.dp))

                            Text(
                                text = conversation.lastMessage,
                                style = MaterialTheme.typography.bodyMedium.copy(color = SecondaryGrayText),
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun ChatDetailScreen(
    roomId: String,
    contactName: String,
    coordinatingItemTitle: String,
    chatViewModel: ChatViewModel,
    onBackClick: () -> Unit
) {
    val messagesByRoom by chatViewModel.messagesByRoom.collectAsState()
    val messages = messagesByRoom[roomId].orEmpty()
    var messageInput by rememberSaveable { mutableStateOf("") }

    Scaffold(
        topBar = {
            Column {
                // Cabecera compacta sin espacio sobrante
                Surface(
                    color = BabyLavender,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        modifier = Modifier
                            .fillMaxWidth()
                            .statusBarsPadding()
                            .height(48.dp)
                            .padding(horizontal = 8.dp)
                    ) {
                        IconButton(onClick = onBackClick) {
                            Icon(
                                imageVector = Icons.AutoMirrored.Filled.ArrowBackIos,
                                contentDescription = "Volver",
                                tint = PureWhite,
                                modifier = Modifier.size(20.dp)
                            )
                        }
                        Box(
                            contentAlignment = Alignment.Center,
                            modifier = Modifier
                                .size(32.dp)
                                .clip(CircleShape)
                                .background(PureWhite.copy(alpha = 0.25f))
                        ) {
                            Text(
                                text = contactName.firstOrNull()?.uppercase() ?: "L",
                                color = PureWhite,
                                fontWeight = FontWeight.Bold,
                                fontSize = 14.sp
                            )
                        }
                        Spacer(modifier = Modifier.width(10.dp))
                        Text(
                            text = contactName,
                            color = PureWhite,
                            fontWeight = FontWeight.SemiBold,
                            fontSize = 17.sp
                        )
                    }
                }

                // Banner superior fijo bajo la cabecera: "📦 Coordinando: [Nombre del Artículo]"
                Surface(
                    color = SoftLavender,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        modifier = Modifier.padding(horizontal = 16.dp, vertical = 8.dp)
                    ) {
                        Text(
                            text = "📦 Coordinando: $coordinatingItemTitle",
                            color = CharcoalText,
                            fontWeight = FontWeight.SemiBold,
                            fontSize = 13.sp
                        )
                    }
                }
            }
        },
        bottomBar = {
            Surface(
                color = PureWhite,
                shadowElevation = 6.dp,
                modifier = Modifier.fillMaxWidth()
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier
                        .fillMaxWidth()
                        .navigationBarsPadding()
                        .padding(horizontal = 12.dp, vertical = 8.dp)
                ) {
                    IconButton(
                        onClick = {
                            chatViewModel.sendMessage(
                                roomId = roomId,
                                content = "📍 Punto de encuentro sugerido en el barrio (sin GPS)."
                            )
                        },
                        modifier = Modifier
                            .size(40.dp)
                            .clip(CircleShape)
                            .background(SoftLavender)
                    ) {
                        Icon(
                            imageVector = Icons.Default.Add,
                            contentDescription = "Adjuntar nota de entrega",
                            tint = BabyLavenderDark
                        )
                    }

                    Spacer(modifier = Modifier.width(8.dp))

                    WawitappTextField(
                        value = messageInput,
                        onValueChange = { messageInput = it },
                        placeholder = "Escribe un mensaje...",
                        modifier = Modifier.weight(1f)
                    )

                    Spacer(modifier = Modifier.width(8.dp))

                    IconButton(
                        onClick = {
                            if (messageInput.isNotBlank()) {
                                chatViewModel.sendMessage(roomId = roomId, content = messageInput)
                                messageInput = ""
                            }
                        },
                        modifier = Modifier
                            .size(44.dp)
                            .clip(CircleShape)
                            .background(BabyLavender)
                    ) {
                        Icon(
                            imageVector = Icons.AutoMirrored.Filled.Send,
                            contentDescription = "Enviar mensaje",
                            tint = PureWhite
                        )
                    }
                }
            }
        },
        contentWindowInsets = WindowInsets(0, 0, 0, 0),
        containerColor = PureWhite
    ) { innerPadding ->
        LazyColumn(
            contentPadding = PaddingValues(horizontal = 16.dp, vertical = 12.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
        ) {
            items(messages, key = { it.id }) { msg ->
                ChatBubbleItem(message = msg)
            }
        }
    }
}

@Composable
private fun ChatBubbleItem(message: ChatMessage) {
    val isSent = message.isSentByMe
    Box(
        contentAlignment = if (isSent) Alignment.CenterEnd else Alignment.CenterStart,
        modifier = Modifier.fillMaxWidth()
    ) {
        Surface(
            color = if (isSent) BabyLavender else ReceivedBubbleGray,
            shape = RoundedCornerShape(
                topStart = 16.dp,
                topEnd = 16.dp,
                bottomStart = if (isSent) 16.dp else 4.dp,
                bottomEnd = if (isSent) 4.dp else 16.dp
            ),
            modifier = Modifier.widthIn(max = 290.dp)
        ) {
            Column(modifier = Modifier.padding(horizontal = 14.dp, vertical = 9.dp)) {
                Text(
                    text = message.content,
                    color = if (isSent) PureWhite else CharcoalText,
                    fontSize = 15.sp
                )
                Spacer(modifier = Modifier.height(3.dp))
                Text(
                    text = message.timestamp,
                    color = if (isSent) PureWhite.copy(alpha = 0.8f) else SecondaryGrayText,
                    fontSize = 11.sp,
                    modifier = Modifier.align(Alignment.End)
                )
            }
        }
    }
}
