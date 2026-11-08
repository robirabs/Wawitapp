package com.wawitapp.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.VerifiedUser
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.wawitapp.ui.theme.BabyLavender
import com.wawitapp.ui.theme.CharcoalText
import com.wawitapp.ui.theme.PureWhite
import com.wawitapp.ui.theme.SoftLavender
import com.wawitapp.ui.theme.WawitappCard
import com.wawitapp.ui.theme.WawitappTopBar

@Composable
fun AboutScreen(
    onBackClick: () -> Unit
) {
    Scaffold(
        topBar = {
            WawitappTopBar(
                title = "Sobre Wawitapp",
                onBackClick = onBackClick
            )
        },
        contentWindowInsets = WindowInsets(0, 0, 0, 0),
        containerColor = PureWhite
    ) { innerPadding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp, vertical = 14.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            AboutInfoCard(
                icon = Icons.Default.Favorite,
                title = "¿Qué es Wawitapp?",
                description = "Una red social y de donación exclusiva para familias con niños de 0 a 3 años, diseñada para el apoyo mutuo y estrictamente sin fines de lucro."
            )

            AboutInfoCard(
                icon = Icons.Default.VerifiedUser,
                title = "Nuestra Regla Clave",
                description = "Al cumplir el niño los 3 años, el perfil pasa a modo 'Histórico': ya no se podrán solicitar donaciones para evitar posibles abusos, pero el usuario podrá seguir donando a otros."
            )

            AboutInfoCard(
                icon = Icons.Default.LocationOn,
                title = "Donaciones en tu Zona",
                description = "Todo en la plataforma es gratuito. Ingresa tu ubicación manualmente (tu barrio o ciudad) para encontrar artículos y apoyo cerca de ti sin comprometer tu privacidad."
            )
        }
    }
}

@Composable
private fun AboutInfoCard(
    icon: ImageVector,
    title: String,
    description: String
) {
    WawitappCard(
        containerColor = SoftLavender,
        modifier = Modifier.fillMaxWidth()
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(18.dp)
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically
            ) {
                Surface(
                    shape = CircleShape,
                    color = BabyLavender.copy(alpha = 0.2f),
                    modifier = Modifier.size(38.dp)
                ) {
                    Icon(
                        imageVector = icon,
                        contentDescription = null,
                        tint = BabyLavender,
                        modifier = Modifier.padding(8.dp)
                    )
                }
                Spacer(modifier = Modifier.width(12.dp))
                Text(
                    text = title,
                    style = MaterialTheme.typography.titleLarge.copy(
                        fontWeight = FontWeight.Bold,
                        color = CharcoalText
                    )
                )
            }

            Spacer(modifier = Modifier.height(8.dp))

            Text(
                text = description,
                style = MaterialTheme.typography.bodyLarge.copy(
                    color = CharcoalText
                )
            )
        }
    }
}
