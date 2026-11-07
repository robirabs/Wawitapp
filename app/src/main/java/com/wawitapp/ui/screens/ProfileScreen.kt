package com.wawitapp.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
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
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ExitToApp
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowRight
import androidx.compose.material.icons.filled.Bookmark
import androidx.compose.material.icons.filled.CalendarMonth
import androidx.compose.material.icons.filled.ChildCare
import androidx.compose.material.icons.filled.CloudOff
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.SwapHoriz
import androidx.compose.material.icons.filled.VerifiedUser
import androidx.compose.material.icons.filled.VolunteerActivism
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.DatePicker
import androidx.compose.material3.DatePickerDialog
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.rememberDatePickerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.wawitapp.domain.util.BabyAgeValidator
import com.wawitapp.ui.theme.ActiveGreenBadge
import com.wawitapp.ui.theme.ActiveGreenBg
import com.wawitapp.ui.theme.BabyLavender
import com.wawitapp.ui.theme.BabyLavenderDark
import com.wawitapp.ui.theme.CharcoalText
import com.wawitapp.ui.theme.CoralHeart
import com.wawitapp.ui.theme.HistoricalAmberBg
import com.wawitapp.ui.theme.HistoricalAmberText
import com.wawitapp.ui.theme.PureWhite
import com.wawitapp.ui.theme.SecondaryGrayText
import com.wawitapp.ui.theme.SoftLavender
import com.wawitapp.ui.theme.UltraLightGray
import com.wawitapp.ui.theme.WawitappCard
import com.wawitapp.ui.theme.WawitappTextField
import com.wawitapp.ui.theme.WawitappTopBar
import com.wawitapp.viewmodel.AuthViewModel
import com.wawitapp.viewmodel.DonationsViewModel
import com.wawitapp.viewmodel.ForumsViewModel
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneOffset

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ProfileScreen(
    authViewModel: AuthViewModel,
    donationsViewModel: DonationsViewModel,
    forumsViewModel: ForumsViewModel,
    onNavigateToAbout: () -> Unit,
    onLogout: () -> Unit
) {
    val currentUser by authViewModel.currentUser.collectAsState()
    val allDonations by donationsViewModel.filteredDonations.collectAsState()
    val pinnedRecipes by forumsViewModel.pinnedRecipes.collectAsState()

    val userName = currentUser?.fullName ?: "María López"
    val userEmail = currentUser?.email ?: "maria.lopez@wawitapp.es"
    val userLocation = currentUser?.manualLocation ?: "Centro, Madrid"
    val babyBirthDate = currentUser?.babyBirthDate ?: LocalDate.now().minusMonths(8)

    val isHistoricalMode = BabyAgeValidator.isHistoricalMode(babyBirthDate)
    val ageInMonths = BabyAgeValidator.getAgeInMonths(babyBirthDate)
    val myDonations = allDonations.filter {
        it.donorId == currentUser?.id || it.donorName.equals(userName, ignoreCase = true)
    }

    var showEditProfileDialog by remember { mutableStateOf(false) }
    var showBirthDatePicker by remember { mutableStateOf(false) }

    if (showBirthDatePicker) {
        val datePickerState = rememberDatePickerState()
        DatePickerDialog(
            onDismissRequest = { showBirthDatePicker = false },
            confirmButton = {
                TextButton(
                    onClick = {
                        datePickerState.selectedDateMillis?.let { millis ->
                            val picked = Instant.ofEpochMilli(millis)
                                .atZone(ZoneOffset.UTC)
                                .toLocalDate()
                            authViewModel.updateProfile(
                                fullName = userName,
                                manualLocation = userLocation,
                                babyBirthDate = picked
                            )
                        }
                        showBirthDatePicker = false
                    }
                ) {
                    Text("Guardar", color = BabyLavenderDark, fontWeight = FontWeight.Bold)
                }
            },
            dismissButton = {
                TextButton(onClick = { showBirthDatePicker = false }) {
                    Text("Cancelar", color = SecondaryGrayText)
                }
            }
        ) {
            DatePicker(state = datePickerState)
        }
    }

    if (showEditProfileDialog) {
        EditProfileDialog(
            initialName = userName,
            initialLocation = userLocation,
            onDismiss = { showEditProfileDialog = false },
            onSave = { newName, newLocation ->
                authViewModel.updateProfile(
                    fullName = newName,
                    manualLocation = newLocation,
                    babyBirthDate = babyBirthDate
                )
                showEditProfileDialog = false
            }
        )
    }

    Scaffold(
        topBar = {
            WawitappTopBar(
                title = "Mi Perfil",
                actions = {
                    IconButton(onClick = { showEditProfileDialog = true }) {
                        Icon(
                            imageVector = Icons.Default.Edit,
                            contentDescription = "Editar Perfil",
                            tint = PureWhite
                        )
                    }
                }
            )
        },
        containerColor = UltraLightGray
    ) { innerPadding ->
        LazyColumn(
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp),
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
        ) {
            // 1. Tarjeta Principal de Perfil estilo iOS
            item {
                WawitappCard(
                    containerColor = PureWhite,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(
                        horizontalAlignment = Alignment.CenterHorizontally,
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(24.dp)
                    ) {
                        // Avatar circular con gradiente lavanda
                        Box(
                            contentAlignment = Alignment.Center,
                            modifier = Modifier
                                .size(84.dp)
                                .clip(CircleShape)
                                .background(
                                    brush = Brush.linearGradient(
                                        colors = listOf(BabyLavender, BabyLavenderDark)
                                    )
                                )
                        ) {
                            val initials = userName.trim()
                                .split(" ")
                                .filter { it.isNotEmpty() }
                                .take(2)
                                .joinToString("") { it.first().uppercase() }
                                .ifEmpty { "M" }
                            Text(
                                text = initials,
                                color = PureWhite,
                                fontSize = 30.sp,
                                fontWeight = FontWeight.Bold
                            )
                        }

                        Spacer(modifier = Modifier.height(14.dp))

                        Text(
                            text = userName,
                            style = MaterialTheme.typography.headlineMedium
                        )

                        Spacer(modifier = Modifier.height(4.dp))

                        Text(
                            text = userEmail,
                            style = MaterialTheme.typography.bodyMedium.copy(color = SecondaryGrayText)
                        )

                        Spacer(modifier = Modifier.height(8.dp))

                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(
                                imageVector = Icons.Default.LocationOn,
                                contentDescription = null,
                                tint = BabyLavender,
                                modifier = Modifier.size(16.dp)
                            )
                            Spacer(modifier = Modifier.width(4.dp))
                            Text(
                                text = "$userLocation (Ubicación manual · Sin GPS)",
                                style = MaterialTheme.typography.bodySmall.copy(
                                    color = CharcoalText,
                                    fontWeight = FontWeight.Medium
                                )
                            )
                        }

                        Spacer(modifier = Modifier.height(14.dp))

                        // Píldora de estado del perfil (Modo Activo vs Modo Histórico)
                        Surface(
                            color = if (isHistoricalMode) HistoricalAmberBg else ActiveGreenBg,
                            shape = RoundedCornerShape(50)
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                modifier = Modifier.padding(horizontal = 14.dp, vertical = 7.dp)
                            ) {
                                Icon(
                                    imageVector = Icons.Default.VerifiedUser,
                                    contentDescription = null,
                                    tint = if (isHistoricalMode) HistoricalAmberText else ActiveGreenBadge,
                                    modifier = Modifier.size(16.dp)
                                )
                                Spacer(modifier = Modifier.width(6.dp))
                                Text(
                                    text = if (isHistoricalMode) {
                                        "Modo Histórico · Bebé de $ageInMonths meses (≥ 3 años)"
                                    } else {
                                        "Modo Activo · Bebé de $ageInMonths meses (< 3 años)"
                                    },
                                    color = if (isHistoricalMode) HistoricalAmberText else ActiveGreenBadge,
                                    fontWeight = FontWeight.SemiBold,
                                    fontSize = 13.sp
                                )
                            }
                        }

                        Spacer(modifier = Modifier.height(18.dp))

                        // Estadísticas rápidas del usuario
                        Row(
                            horizontalArrangement = Arrangement.SpaceEvenly,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            ProfileStatItem(
                                count = "${myDonations.size}",
                                label = "Mis Donaciones"
                            )
                            ProfileStatItem(
                                count = "${pinnedRecipes.size}",
                                label = "Recetas Fijadas"
                            )
                            ProfileStatItem(
                                count = "$ageInMonths m",
                                label = "Edad Bebé"
                            )
                        }
                    }
                }
            }

            // 2. Tarjeta de Regla de 36 Meses y Edad del Bebé
            item {
                WawitappCard(
                    containerColor = SoftLavender,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(18.dp)) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Icon(
                                    imageVector = Icons.Default.ChildCare,
                                    contentDescription = null,
                                    tint = BabyLavenderDark
                                )
                                Spacer(modifier = Modifier.width(8.dp))
                                Text(
                                    text = "Etapa de tu Bebé (0 a 36 meses)",
                                    style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold)
                                )
                            }
                            TextButton(onClick = { showBirthDatePicker = true }) {
                                Icon(
                                    imageVector = Icons.Default.CalendarMonth,
                                    contentDescription = null,
                                    tint = BabyLavenderDark,
                                    modifier = Modifier.size(16.dp)
                                )
                                Spacer(modifier = Modifier.width(4.dp))
                                Text(
                                    text = BabyAgeValidator.formatBirthDateForDisplay(babyBirthDate),
                                    color = BabyLavenderDark,
                                    fontWeight = FontWeight.SemiBold,
                                    fontSize = 13.sp
                                )
                            }
                        }

                        Spacer(modifier = Modifier.height(8.dp))

                        val progress = (ageInMonths.toFloat() / 36f).coerceIn(0f, 1f)
                        LinearProgressIndicator(
                            progress = { progress },
                            color = if (isHistoricalMode) HistoricalAmberText else BabyLavenderDark,
                            trackColor = PureWhite,
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(8.dp)
                                .clip(RoundedCornerShape(50))
                        )

                        Spacer(modifier = Modifier.height(10.dp))

                        Text(
                            text = if (isHistoricalMode) {
                                "Tu peque ya superó los 36 meses. Puedes seguir donando artículos y aconsejando en foros, pero la solicitud de donaciones está desactivada para priorizar a nuevos padres primerizos."
                            } else {
                                "Te quedan ${(36 - ageInMonths).coerceAtLeast(0)} meses dentro del Modo Activo para solicitar y publicar artículos gratuitamente."
                            },
                            style = MaterialTheme.typography.bodyMedium.copy(color = CharcoalText)
                        )

                        Spacer(modifier = Modifier.height(10.dp))

                        Surface(
                            onClick = { authViewModel.toggleHistoricalModeForDemo() },
                            color = PureWhite,
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.Center,
                                modifier = Modifier.padding(vertical = 10.dp, horizontal = 12.dp)
                            ) {
                                Icon(
                                    imageVector = Icons.Default.SwapHoriz,
                                    contentDescription = null,
                                    tint = BabyLavenderDark,
                                    modifier = Modifier.size(18.dp)
                                )
                                Spacer(modifier = Modifier.width(6.dp))
                                Text(
                                    text = if (isHistoricalMode) {
                                        "Simular Bebé < 3 años (Pasar a Modo Activo)"
                                    } else {
                                        "Simular Bebé ≥ 3 años (Probar Modo Histórico)"
                                    },
                                    color = BabyLavenderDark,
                                    fontWeight = FontWeight.SemiBold,
                                    fontSize = 13.sp
                                )
                            }
                        }
                    }
                }
            }

            // 3. Mis Recetas Fijadas desde Foros de Apoyo
            item {
                WawitappCard(
                    containerColor = PureWhite,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(18.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(
                                imageVector = Icons.Default.Bookmark,
                                contentDescription = null,
                                tint = BabyLavender
                            )
                            Spacer(modifier = Modifier.width(8.dp))
                            Text(
                                text = "Mis Recetas Fijadas (${pinnedRecipes.size})",
                                style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold)
                            )
                        }

                        Spacer(modifier = Modifier.height(10.dp))

                        if (pinnedRecipes.isEmpty()) {
                            Text(
                                text = "Aún no has fijado recetas. Ve a la pestaña Foros > Recetas y Alimentación y pulsa 'Fijar receta'.",
                                style = MaterialTheme.typography.bodyMedium.copy(color = SecondaryGrayText)
                            )
                        } else {
                            pinnedRecipes.forEachIndexed { index, recipe ->
                                if (index > 0) {
                                    HorizontalDivider(
                                        color = UltraLightGray,
                                        modifier = Modifier.padding(vertical = 8.dp)
                                    )
                                }
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    modifier = Modifier.fillMaxWidth()
                                ) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(
                                            text = "🍲 ${recipe.title}",
                                            style = MaterialTheme.typography.bodyLarge.copy(fontWeight = FontWeight.SemiBold)
                                        )
                                        Text(
                                            text = "Por ${recipe.authorName}",
                                            style = MaterialTheme.typography.bodySmall
                                        )
                                    }
                                    TextButton(onClick = { forumsViewModel.togglePinRecipe(recipe.id) }) {
                                        Text("Quitar", color = CoralHeart, fontSize = 12.sp)
                                    }
                                }
                            }
                        }
                    }
                }
            }

            // 4. Mis Donaciones Publicadas
            item {
                WawitappCard(
                    containerColor = PureWhite,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(18.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(
                                imageVector = Icons.Default.VolunteerActivism,
                                contentDescription = null,
                                tint = BabyLavender
                            )
                            Spacer(modifier = Modifier.width(8.dp))
                            Text(
                                text = "Mis Donaciones Publicadas (${myDonations.size})",
                                style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold)
                            )
                        }

                        Spacer(modifier = Modifier.height(10.dp))

                        if (myDonations.isEmpty()) {
                            Text(
                                text = "Todavía no has publicado artículos. Usa el botón '+' en la pestaña Donaciones para compartir lo que tu bebé ya no use.",
                                style = MaterialTheme.typography.bodyMedium.copy(color = SecondaryGrayText)
                            )
                        } else {
                            myDonations.forEachIndexed { index, donation ->
                                if (index > 0) {
                                    HorizontalDivider(
                                        color = UltraLightGray,
                                        modifier = Modifier.padding(vertical = 8.dp)
                                    )
                                }
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    modifier = Modifier.fillMaxWidth()
                                ) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(
                                            text = donation.title,
                                            style = MaterialTheme.typography.bodyLarge.copy(fontWeight = FontWeight.SemiBold)
                                        )
                                        Text(
                                            text = "${donation.category} · ${donation.manualLocation}",
                                            style = MaterialTheme.typography.bodySmall
                                        )
                                    }
                                    Surface(
                                        color = SoftLavender,
                                        shape = RoundedCornerShape(50)
                                    ) {
                                        Text(
                                            text = "Activa",
                                            color = BabyLavenderDark,
                                            fontSize = 11.sp,
                                            fontWeight = FontWeight.SemiBold,
                                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            }

            // 5. Menú de Ajustes estilo iOS Grouped List
            item {
                WawitappCard(
                    containerColor = PureWhite,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.fillMaxWidth()) {
                        IosSettingsRow(
                            icon = Icons.Default.Edit,
                            title = "Editar nombre y ubicación manual",
                            subtitle = "$userName · $userLocation",
                            onClick = { showEditProfileDialog = true }
                        )
                        HorizontalDivider(color = UltraLightGray)
                        IosSettingsRow(
                            icon = Icons.Default.CloudOff,
                            title = "Modo de funcionamiento",
                            subtitle = "Local (Listo para conectar a Supabase más adelante)",
                            onClick = {}
                        )
                        HorizontalDivider(color = UltraLightGray)
                        IosSettingsRow(
                            icon = Icons.Default.Info,
                            title = "Sobre Wawitapp y Normativas",
                            subtitle = "Filosofía 100% gratuita y sin GPS",
                            onClick = onNavigateToAbout
                        )
                        HorizontalDivider(color = UltraLightGray)
                        IosSettingsRow(
                            icon = Icons.AutoMirrored.Filled.ExitToApp,
                            title = "Cerrar Sesión",
                            subtitle = "Volver a la pantalla de bienvenida",
                            tint = CoralHeart,
                            onClick = { authViewModel.logout(onLogout) }
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun ProfileStatItem(
    count: String,
    label: String
) {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Text(
            text = count,
            style = MaterialTheme.typography.titleLarge.copy(
                fontWeight = FontWeight.Bold,
                color = BabyLavenderDark
            )
        )
        Text(
            text = label,
            style = MaterialTheme.typography.bodySmall
        )
    }
}

@Composable
private fun IosSettingsRow(
    icon: ImageVector,
    title: String,
    subtitle: String,
    tint: androidx.compose.ui.graphics.Color = BabyLavenderDark,
    onClick: () -> Unit
) {
    Row(
        verticalAlignment = Alignment.CenterVertically,
        modifier = Modifier
            .fillMaxWidth()
            .clickable(onClick = onClick)
            .padding(horizontal = 18.dp, vertical = 14.dp)
    ) {
        Surface(
            color = tint.copy(alpha = 0.14f),
            shape = RoundedCornerShape(10.dp),
            modifier = Modifier.size(36.dp)
        ) {
            Icon(
                imageVector = icon,
                contentDescription = null,
                tint = tint,
                modifier = Modifier.padding(8.dp)
            )
        }
        Spacer(modifier = Modifier.width(12.dp))
        Column(modifier = Modifier.weight(1f)) {
            Text(
                text = title,
                style = MaterialTheme.typography.bodyLarge.copy(
                    fontWeight = FontWeight.SemiBold,
                    color = if (tint == CoralHeart) CoralHeart else CharcoalText
                )
            )
            Text(
                text = subtitle,
                style = MaterialTheme.typography.bodySmall
            )
        }
        Icon(
            imageVector = Icons.AutoMirrored.Filled.KeyboardArrowRight,
            contentDescription = null,
            tint = SecondaryGrayText
        )
    }
}

@Composable
private fun EditProfileDialog(
    initialName: String,
    initialLocation: String,
    onDismiss: () -> Unit,
    onSave: (name: String, location: String) -> Unit
) {
    var name by remember { mutableStateOf(initialName) }
    var location by remember { mutableStateOf(initialLocation) }

    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = PureWhite,
        title = {
            Text(
                text = "Editar Mi Perfil",
                style = MaterialTheme.typography.titleLarge
            )
        },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                WawitappTextField(
                    value = name,
                    onValueChange = { name = it },
                    label = "Nombre Completo",
                    placeholder = "Tu nombre"
                )
                WawitappTextField(
                    value = location,
                    onValueChange = { location = it },
                    label = "Ubicación Manual (Barrio / Ciudad)",
                    placeholder = "Ej. Centro, Madrid"
                )
            }
        },
        confirmButton = {
            TextButton(onClick = { onSave(name, location) }) {
                Text("GUARDAR", color = BabyLavenderDark, fontWeight = FontWeight.Bold)
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) {
                Text("Cancelar", color = SecondaryGrayText)
            }
        }
    )
}
