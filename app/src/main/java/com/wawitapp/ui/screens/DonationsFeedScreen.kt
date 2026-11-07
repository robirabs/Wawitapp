package com.wawitapp.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.AddAPhoto
import androidx.compose.material.icons.filled.ChildCare
import androidx.compose.material.icons.filled.Checkroom
import androidx.compose.material.icons.filled.Crib
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Toys
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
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
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.wawitapp.data.model.DonationCategory
import com.wawitapp.data.model.DonationItem
import com.wawitapp.domain.util.BabyAgeValidator
import com.wawitapp.ui.theme.BabyLavender
import com.wawitapp.ui.theme.CharcoalText
import com.wawitapp.ui.theme.HistoricalAmberBg
import com.wawitapp.ui.theme.HistoricalAmberText
import com.wawitapp.ui.theme.PureWhite
import com.wawitapp.ui.theme.SecondaryGrayText
import com.wawitapp.ui.theme.SoftLavender
import com.wawitapp.ui.theme.UltraLightGray
import com.wawitapp.ui.theme.WawitappCard
import com.wawitapp.ui.theme.WawitappPrimaryButton
import com.wawitapp.ui.theme.WawitappTextField
import com.wawitapp.ui.theme.WawitappTopBar
import com.wawitapp.viewmodel.DonationsViewModel
import java.time.LocalDate

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun DonationsFeedScreen(
    donationsViewModel: DonationsViewModel,
    onContactDonor: (DonationItem) -> Unit
) {
    val currentUser by donationsViewModel.currentUser.collectAsState()
    val searchQuery by donationsViewModel.searchQuery.collectAsState()
    val selectedCategory by donationsViewModel.selectedCategory.collectAsState()
    val donations by donationsViewModel.filteredDonations.collectAsState()

    var selectedDonationForDetail by remember { mutableStateOf<DonationItem?>(null) }
    var showCreateDonationDialog by remember { mutableStateOf(false) }

    val birthDate = currentUser?.babyBirthDate ?: LocalDate.now().minusMonths(8)
    val isHistoricalMode = BabyAgeValidator.isHistoricalMode(birthDate)

    Scaffold(
        topBar = {
            WawitappTopBar(
                title = "Donaciones Cerca",
                actions = {
                    Surface(
                        onClick = { donationsViewModel.toggleHistoricalModeForDemo() },
                        shape = RoundedCornerShape(50),
                        color = PureWhite.copy(alpha = 0.22f),
                        modifier = Modifier.padding(end = 12.dp)
                    ) {
                        Text(
                            text = if (isHistoricalMode) "Modo Histórico (≥3a)" else "Modo Activo (<3a)",
                            color = PureWhite,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.SemiBold,
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp)
                        )
                    }
                }
            )
        },
        floatingActionButton = {
            FloatingActionButton(
                onClick = { showCreateDonationDialog = true },
                containerColor = BabyLavender,
                contentColor = PureWhite,
                shape = RoundedCornerShape(50)
            ) {
                Icon(
                    imageVector = Icons.Default.Add,
                    contentDescription = "Publicar nueva donación"
                )
            }
        },
        containerColor = PureWhite
    ) { innerPadding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
        ) {
            // Aviso informativo si el usuario está en Modo Histórico (≥ 36 meses)
            if (isHistoricalMode) {
                Surface(
                    color = HistoricalAmberBg,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        modifier = Modifier.padding(horizontal = 16.dp, vertical = 10.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Default.Info,
                            contentDescription = null,
                            tint = HistoricalAmberText,
                            modifier = Modifier.size(20.dp)
                        )
                        Spacer(modifier = Modifier.width(8.dp))
                        Text(
                            text = "Perfil en Modo Histórico (bebé ≥ 3 años): Puedes publicar donaciones (+), pero la solicitud de artículos está deshabilitada.",
                            style = MaterialTheme.typography.bodyMedium.copy(
                                color = HistoricalAmberText,
                                fontSize = 12.sp
                            )
                        )
                    }
                }
            }

            // Barra de búsqueda: "Buscar pañales..."
            Box(modifier = Modifier.padding(horizontal = 16.dp, vertical = 12.dp)) {
                WawitappTextField(
                    value = searchQuery,
                    onValueChange = donationsViewModel::onSearchQueryChange,
                    placeholder = "Buscar pañales...",
                    leadingIcon = {
                        Icon(
                            imageVector = Icons.Default.Search,
                            contentDescription = null,
                            tint = SecondaryGrayText
                        )
                    }
                )
            }

            // FilterChips horizontales: Todo, Pañales, Ropa, Juguetes, Cuna/Carritos
            LazyRow(
                contentPadding = PaddingValues(horizontal = 16.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                items(DonationCategory.entries) { category ->
                    val isSelected = selectedCategory == category
                    FilterChip(
                        selected = isSelected,
                        onClick = { donationsViewModel.onCategorySelect(category) },
                        label = {
                            Text(
                                text = category.label,
                                fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Normal
                            )
                        },
                        shape = RoundedCornerShape(50),
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = BabyLavender,
                            selectedLabelColor = PureWhite,
                            containerColor = UltraLightGray,
                            labelColor = CharcoalText
                        ),
                        border = FilterChipDefaults.filterChipBorder(
                            enabled = true,
                            selected = isSelected,
                            borderColor = BabyLavender.copy(alpha = 0.3f),
                            selectedBorderColor = BabyLavender
                        )
                    )
                }
            }

            Spacer(modifier = Modifier.height(8.dp))

            // LazyVerticalGrid (2 columnas) mostrando tarjetas de artículos
            LazyVerticalGrid(
                columns = GridCells.Fixed(2),
                contentPadding = PaddingValues(16.dp),
                horizontalArrangement = Arrangement.spacedBy(12.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
                modifier = Modifier.fillMaxSize()
            ) {
                items(donations, key = { it.id }) { item ->
                    DonationGridCard(
                        item = item,
                        onClick = { selectedDonationForDetail = item }
                    )
                }
            }
        }
    }

    // Modal de Detalle del Artículo con botón "Solicitar / Contactar"
    selectedDonationForDetail?.let { item ->
        ModalBottomSheet(
            onDismissRequest = { selectedDonationForDetail = null },
            containerColor = PureWhite
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 24.dp, vertical = 16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Surface(
                        color = SoftLavender,
                        shape = RoundedCornerShape(50)
                    ) {
                        Text(
                            text = item.category,
                            color = BabyLavender,
                            fontWeight = FontWeight.Bold,
                            fontSize = 12.sp,
                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 4.dp)
                        )
                    }
                    Text(
                        text = item.createdAt,
                        style = MaterialTheme.typography.bodyMedium.copy(color = SecondaryGrayText)
                    )
                }

                Text(
                    text = item.title,
                    style = MaterialTheme.typography.headlineMedium
                )

                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(
                        imageVector = Icons.Default.LocationOn,
                        contentDescription = null,
                        tint = BabyLavender,
                        modifier = Modifier.size(18.dp)
                    )
                    Spacer(modifier = Modifier.width(4.dp))
                    Text(
                        text = "${item.manualLocation} · Donado por ${item.donorName}",
                        style = MaterialTheme.typography.bodyMedium.copy(color = SecondaryGrayText)
                    )
                }

                Text(
                    text = item.description,
                    style = MaterialTheme.typography.bodyLarge
                )

                if (isHistoricalMode) {
                    WawitappCard(
                        containerColor = SoftLavender,
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text(
                            text = "⚠️ Tu perfil está en Modo Histórico (bebé ≥ 36 meses). Para garantizar el apoyo a nuevos padres primerizos, el botón de solicitar donaciones se encuentra bloqueado, pero puedes seguir publicando artículos.",
                            style = MaterialTheme.typography.bodyMedium.copy(color = CharcoalText),
                            modifier = Modifier.padding(14.dp)
                        )
                    }
                }

                Spacer(modifier = Modifier.height(4.dp))

                WawitappPrimaryButton(
                    text = if (isHistoricalMode) {
                        "SOLICITAR BLOQUEADO (MODO HISTÓRICO)"
                    } else {
                        "Solicitar / Contactar"
                    },
                    enabled = !isHistoricalMode,
                    onClick = {
                        val targetItem = item
                        selectedDonationForDetail = null
                        onContactDonor(targetItem)
                    }
                )

                Spacer(modifier = Modifier.height(20.dp))
            }
        }
    }

    // Diálogo para publicar una nueva donación (accesible tanto en Modo Activo como en Modo Histórico)
    if (showCreateDonationDialog) {
        CreateDonationDialog(
            onDismiss = { showCreateDonationDialog = false },
            onPublish = { title, description, category ->
                donationsViewModel.publishDonation(
                    title = title,
                    description = description,
                    category = category,
                    onPublished = { showCreateDonationDialog = false }
                )
            }
        )
    }
}

@Composable
private fun DonationGridCard(
    item: DonationItem,
    onClick: () -> Unit
) {
    WawitappCard(
        onClick = onClick,
        containerColor = PureWhite,
        modifier = Modifier.fillMaxWidth()
    ) {
        Column(modifier = Modifier.fillMaxWidth()) {
            // Imagen cuadrada superior
            Box(
                contentAlignment = Alignment.Center,
                modifier = Modifier
                    .fillMaxWidth()
                    .aspectRatio(1f)
                    .background(SoftLavender)
            ) {
                val categoryIcon = when (item.category) {
                    "Pañales" -> Icons.Default.ChildCare
                    "Ropa" -> Icons.Default.Checkroom
                    "Juguetes" -> Icons.Default.Toys
                    else -> Icons.Default.Crib
                }
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Icon(
                        imageVector = categoryIcon,
                        contentDescription = item.title,
                        tint = BabyLavender,
                        modifier = Modifier.size(48.dp)
                    )
                    Spacer(modifier = Modifier.height(6.dp))
                    Surface(
                        color = PureWhite.copy(alpha = 0.85f),
                        shape = RoundedCornerShape(50)
                    ) {
                        Text(
                            text = item.category,
                            color = BabyLavender,
                            fontSize = 11.sp,
                            fontWeight = FontWeight.SemiBold,
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 3.dp)
                        )
                    }
                }
            }

            Column(modifier = Modifier.padding(12.dp)) {
                Text(
                    text = item.title,
                    style = MaterialTheme.typography.titleMedium,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )

                Spacer(modifier = Modifier.height(6.dp))

                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(
                        imageVector = Icons.Default.LocationOn,
                        contentDescription = null,
                        tint = BabyLavender,
                        modifier = Modifier.size(14.dp)
                    )
                    Spacer(modifier = Modifier.width(3.dp))
                    Text(
                        text = item.manualLocation,
                        style = MaterialTheme.typography.bodyMedium.copy(
                            color = SecondaryGrayText,
                            fontSize = 12.sp
                        ),
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }
            }
        }
    }
}

@Composable
private fun CreateDonationDialog(
    onDismiss: () -> Unit,
    onPublish: (title: String, description: String, category: String) -> Unit
) {
    var title by remember { mutableStateOf("") }
    var description by remember { mutableStateOf("") }
    var selectedCategory by remember { mutableStateOf(DonationCategory.PANALES.label) }
    val publishCategories = listOf("Pañales", "Ropa", "Juguetes", "Cuna/Carritos")

    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = PureWhite,
        title = {
            Text(
                text = "Publicar Donación Gratuita",
                style = MaterialTheme.typography.titleLarge
            )
        },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Surface(
                    color = SoftLavender,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(84.dp)
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.Center,
                        modifier = Modifier.padding(12.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Default.AddAPhoto,
                            contentDescription = null,
                            tint = BabyLavender
                        )
                        Spacer(modifier = Modifier.width(8.dp))
                        Text(
                            text = "Subir foto a Supabase Storage",
                            color = CharcoalText,
                            fontWeight = FontWeight.Medium
                        )
                    }
                }

                WawitappTextField(
                    value = title,
                    onValueChange = { title = it },
                    label = "Título del artículo",
                    placeholder = "Ej. Paquetes pañales L2"
                )

                LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    items(publishCategories) { cat ->
                        FilterChip(
                            selected = selectedCategory == cat,
                            onClick = { selectedCategory = cat },
                            label = { Text(cat, fontSize = 12.sp) },
                            colors = FilterChipDefaults.filterChipColors(
                                selectedContainerColor = BabyLavender,
                                selectedLabelColor = PureWhite
                            )
                        )
                    }
                }

                WawitappTextField(
                    value = description,
                    onValueChange = { description = it },
                    label = "Descripción y estado",
                    placeholder = "Ej. Sin abrir, entrega en mano en mi barrio",
                    singleLine = false
                )
            }
        },
        confirmButton = {
            TextButton(
                onClick = { onPublish(title, description, selectedCategory) }
            ) {
                Text("PUBLICAR", color = BabyLavender, fontWeight = FontWeight.Bold)
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) {
                Text("Cancelar", color = SecondaryGrayText)
            }
        }
    )
}
