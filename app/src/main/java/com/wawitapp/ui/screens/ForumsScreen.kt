package com.wawitapp.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Bookmark
import androidx.compose.material.icons.filled.BookmarkBorder
import androidx.compose.material.icons.filled.ThumbUp
import androidx.compose.material.icons.outlined.ThumbUp
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.wawitapp.data.model.ForumCategory
import com.wawitapp.data.model.ForumThread
import com.wawitapp.ui.theme.BabyLavender
import com.wawitapp.ui.theme.CharcoalText
import com.wawitapp.ui.theme.PureWhite
import com.wawitapp.ui.theme.SecondaryGrayText
import com.wawitapp.ui.theme.SoftLavender
import com.wawitapp.ui.theme.UltraLightGray
import com.wawitapp.ui.theme.WawitappCard
import com.wawitapp.ui.theme.WawitappTextField
import com.wawitapp.ui.theme.WawitappTopBar
import com.wawitapp.viewmodel.ForumsViewModel

@Composable
fun ForumsScreen(
    forumsViewModel: ForumsViewModel
) {
    val searchQuery by forumsViewModel.searchQuery.collectAsState()
    val selectedCategoryId by forumsViewModel.selectedCategoryId.collectAsState()
    val threads by forumsViewModel.visibleThreads.collectAsState()
    val pinnedRecipes by forumsViewModel.pinnedRecipes.collectAsState()

    var showCreateThreadDialog by remember { mutableStateOf(false) }
    var activeReplyThread by remember { mutableStateOf<ForumThread?>(null) }

    val selectedCategory = forumsViewModel.categories.firstOrNull { it.id == selectedCategoryId }

    Scaffold(
        topBar = {
            WawitappTopBar(
                title = selectedCategory?.title ?: "Foros de Apoyo",
                onBackClick = if (selectedCategoryId != null) {
                    { forumsViewModel.selectCategory(null) }
                } else {
                    null
                }
            )
        },
        floatingActionButton = {
            FloatingActionButton(
                onClick = { showCreateThreadDialog = true },
                containerColor = BabyLavender,
                contentColor = PureWhite,
                shape = RoundedCornerShape(50)
            ) {
                Icon(Icons.Default.Add, contentDescription = "Crear nuevo hilo")
            }
        },
        containerColor = PureWhite
    ) { innerPadding ->
        LazyColumn(
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
        ) {
            // Buscador: "🔍 Buscar en foros..."
            item {
                WawitappTextField(
                    value = searchQuery,
                    onValueChange = forumsViewModel::onSearchQueryChange,
                    placeholder = "🔍 Buscar en foros..."
                )
            }

            // Recetas fijadas en el perfil personal del usuario
            if (pinnedRecipes.isNotEmpty() && selectedCategoryId == null) {
                item {
                    WawitappCard(
                        containerColor = SoftLavender,
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(modifier = Modifier.padding(14.dp)) {
                            Text(
                                text = "📌 Mis Recetas Fijadas en Perfil (${pinnedRecipes.size})",
                                style = MaterialTheme.typography.titleMedium.copy(
                                    color = CharcoalText,
                                    fontWeight = FontWeight.Bold
                                )
                            )
                            Spacer(modifier = Modifier.height(4.dp))
                            pinnedRecipes.forEach { recipe ->
                                Text(
                                    text = "• ${recipe.title}",
                                    style = MaterialTheme.typography.bodyMedium.copy(color = CharcoalText)
                                )
                            }
                        }
                    }
                }
            }

            // Sección "Categorías Destacadas" cuando estamos en la vista raíz
            if (selectedCategoryId == null) {
                item {
                    Text(
                        text = "Categorías Destacadas",
                        style = MaterialTheme.typography.titleLarge.copy(fontWeight = FontWeight.Bold)
                    )
                }

                items(forumsViewModel.categories, key = { it.id }) { category ->
                    ForumCategoryCard(
                        category = category,
                        onClick = { forumsViewModel.selectCategory(category.id) }
                    )
                }

                item {
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = "Hilos Recientes y Destacados",
                        style = MaterialTheme.typography.titleLarge.copy(fontWeight = FontWeight.Bold)
                    )
                }
            }

            // Listado de hilos con Upvote, Fijar Recetas y Respuestas
            items(threads, key = { it.id }) { thread ->
                ForumThreadCard(
                    thread = thread,
                    onUpvoteThread = { forumsViewModel.toggleThreadUpvote(thread.id) },
                    onTogglePinRecipe = { forumsViewModel.togglePinRecipe(thread.id) },
                    onUpvoteReply = { replyId ->
                        forumsViewModel.toggleReplyUpvote(thread.id, replyId)
                    },
                    onReplyClick = { activeReplyThread = thread }
                )
            }
        }
    }

    if (showCreateThreadDialog) {
        CreateForumThreadDialog(
            initialCategoryId = selectedCategoryId ?: "RECETAS",
            onDismiss = { showCreateThreadDialog = false },
            onCreate = { catId, title, body ->
                forumsViewModel.createThread(
                    categoryId = catId,
                    title = title,
                    body = body,
                    isRecipe = catId == "RECETAS"
                )
                showCreateThreadDialog = false
            }
        )
    }

    activeReplyThread?.let { thread ->
        ReplyThreadDialog(
            threadTitle = thread.title,
            onDismiss = { activeReplyThread = null },
            onSendReply = { replyContent ->
                forumsViewModel.addReply(thread.id, replyContent)
                activeReplyThread = null
            }
        )
    }
}

@Composable
private fun ForumCategoryCard(
    category: ForumCategory,
    onClick: () -> Unit
) {
    WawitappCard(
        onClick = onClick,
        containerColor = SoftLavender,
        modifier = Modifier.fillMaxWidth()
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier
                .fillMaxWidth()
                .padding(16.dp)
        ) {
            Text(
                text = category.emoji,
                fontSize = 30.sp
            )
            Spacer(modifier = Modifier.width(14.dp))
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = category.title,
                    style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold)
                )
                Spacer(modifier = Modifier.height(2.dp))
                Text(
                    text = category.description,
                    style = MaterialTheme.typography.bodyMedium.copy(color = SecondaryGrayText)
                )
            }
            Spacer(modifier = Modifier.width(8.dp))
            Surface(
                color = BabyLavender,
                shape = RoundedCornerShape(50)
            ) {
                Text(
                    text = "${category.activeTopicsCount} temas",
                    color = PureWhite,
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Bold,
                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                )
            }
        }
    }
}

@Composable
private fun ForumThreadCard(
    thread: ForumThread,
    onUpvoteThread: () -> Unit,
    onTogglePinRecipe: () -> Unit,
    onUpvoteReply: (String) -> Unit,
    onReplyClick: () -> Unit
) {
    WawitappCard(
        containerColor = UltraLightGray,
        modifier = Modifier.fillMaxWidth()
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
                modifier = Modifier.fillMaxWidth()
            ) {
                Text(
                    text = "${thread.authorName} · ${thread.relativeTime}",
                    style = MaterialTheme.typography.bodyMedium.copy(
                        color = SecondaryGrayText,
                        fontSize = 12.sp
                    )
                )

                if (thread.isRecipe || thread.categoryId == "RECETAS") {
                    IconButton(
                        onClick = onTogglePinRecipe,
                        modifier = Modifier.size(28.dp)
                    ) {
                        Icon(
                            imageVector = if (thread.isPinnedToProfile) {
                                Icons.Default.Bookmark
                            } else {
                                Icons.Default.BookmarkBorder
                            },
                            contentDescription = "Fijar receta en perfil personal",
                            tint = BabyLavender
                        )
                    }
                }
            }

            Spacer(modifier = Modifier.height(4.dp))

            Text(
                text = thread.title,
                style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold)
            )

            Spacer(modifier = Modifier.height(6.dp))

            Text(
                text = thread.body,
                style = MaterialTheme.typography.bodyMedium.copy(color = CharcoalText)
            )

            Spacer(modifier = Modifier.height(10.dp))

            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
                modifier = Modifier.fillMaxWidth()
            ) {
                TextButton(onClick = onUpvoteThread) {
                    Icon(
                        imageVector = if (thread.isUpvotedByMe) Icons.Default.ThumbUp else Icons.Outlined.ThumbUp,
                        contentDescription = "Votar hilo útil",
                        tint = BabyLavender,
                        modifier = Modifier.size(18.dp)
                    )
                    Spacer(modifier = Modifier.width(6.dp))
                    Text(
                        text = "Útil (${thread.upvotesCount})",
                        color = BabyLavender,
                        fontWeight = FontWeight.Bold
                    )
                }

                if (thread.isRecipe || thread.categoryId == "RECETAS") {
                    TextButton(onClick = onTogglePinRecipe) {
                        Text(
                            text = if (thread.isPinnedToProfile) "📌 Receta fijada" else "Fijar receta",
                            color = BabyLavender,
                            fontSize = 13.sp,
                            fontWeight = FontWeight.SemiBold
                        )
                    }
                }

                TextButton(onClick = onReplyClick) {
                    Text(
                        text = "Responder (${thread.replies.size})",
                        color = SecondaryGrayText,
                        fontSize = 13.sp
                    )
                }
            }

            // Respuestas del hilo con botón de Upvote
            if (thread.replies.isNotEmpty()) {
                Column(
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier.padding(top = 6.dp)
                ) {
                    thread.replies.forEach { reply ->
                        Surface(
                            color = PureWhite,
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                modifier = Modifier.padding(10.dp)
                            ) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(
                                        text = "${reply.authorName} · ${reply.relativeTime}",
                                        style = MaterialTheme.typography.bodyMedium.copy(
                                            color = SecondaryGrayText,
                                            fontSize = 11.sp
                                        )
                                    )
                                    Text(
                                        text = reply.content,
                                        style = MaterialTheme.typography.bodyMedium
                                    )
                                }
                                TextButton(onClick = { onUpvoteReply(reply.id) }) {
                                    Icon(
                                        imageVector = if (reply.isUpvotedByMe) Icons.Default.ThumbUp else Icons.Outlined.ThumbUp,
                                        contentDescription = "Upvote respuesta",
                                        tint = BabyLavender,
                                        modifier = Modifier.size(15.dp)
                                    )
                                    Spacer(modifier = Modifier.width(4.dp))
                                    Text(
                                        text = "${reply.upvotesCount}",
                                        color = BabyLavender,
                                        fontWeight = FontWeight.Bold,
                                        fontSize = 12.sp
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun CreateForumThreadDialog(
    initialCategoryId: String,
    onDismiss: () -> Unit,
    onCreate: (categoryId: String, title: String, body: String) -> Unit
) {
    var title by remember { mutableStateOf("") }
    var body by remember { mutableStateOf("") }

    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = PureWhite,
        title = { Text("Crear Nuevo Hilo en Foros") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                WawitappTextField(
                    value = title,
                    onValueChange = { title = it },
                    label = "Título del hilo o receta",
                    placeholder = "Ej. Papilla de pera y avena sin grumos"
                )
                WawitappTextField(
                    value = body,
                    onValueChange = { body = it },
                    label = "Contenido / Paso a paso",
                    placeholder = "Comparte tu experiencia o receta con otros padres...",
                    singleLine = false
                )
            }
        },
        confirmButton = {
            TextButton(onClick = { onCreate(initialCategoryId, title, body) }) {
                Text("PUBLICAR HILO", color = BabyLavender, fontWeight = FontWeight.Bold)
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) {
                Text("Cancelar", color = SecondaryGrayText)
            }
        }
    )
}

@Composable
private fun ReplyThreadDialog(
    threadTitle: String,
    onDismiss: () -> Unit,
    onSendReply: (String) -> Unit
) {
    var content by remember { mutableStateOf("") }

    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = PureWhite,
        title = { Text("Responder al hilo", style = MaterialTheme.typography.titleMedium) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(
                    text = threadTitle,
                    style = MaterialTheme.typography.bodyMedium.copy(color = SecondaryGrayText)
                )
                WawitappTextField(
                    value = content,
                    onValueChange = { content = it },
                    placeholder = "Escribe tu consejo o respuesta útil...",
                    singleLine = false
                )
            }
        },
        confirmButton = {
            TextButton(onClick = { onSendReply(content) }) {
                Text("ENVIAR", color = BabyLavender, fontWeight = FontWeight.Bold)
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) {
                Text("Cancelar", color = SecondaryGrayText)
            }
        }
    )
}
