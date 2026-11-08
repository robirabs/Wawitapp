package com.wawitapp.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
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
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ChatBubble
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.Forum
import androidx.compose.material.icons.filled.Groups
import androidx.compose.material.icons.filled.Handshake
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.VerifiedUser
import androidx.compose.material.icons.filled.VolunteerActivism
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.wawitapp.ui.theme.BabyLavender
import com.wawitapp.ui.theme.BabyLavenderDark
import com.wawitapp.ui.theme.CharcoalText
import com.wawitapp.ui.theme.PureWhite
import com.wawitapp.ui.theme.SecondaryGrayText
import com.wawitapp.ui.theme.SoftLavender
import com.wawitapp.ui.theme.UltraLightGray
import com.wawitapp.ui.theme.WawitappCard
import com.wawitapp.ui.theme.WawitappIsotype
import com.wawitapp.ui.theme.WawitappTopBar

@OptIn(ExperimentalLayoutApi::class)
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
        containerColor = UltraLightGray
    ) { innerPadding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 18.dp, vertical = 14.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            // Cabecera destacada con identidad de marca
            WawitappCard(
                containerColor = PureWhite,
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(
                    horizontalAlignment = Alignment.CenterHorizontally,
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(
                            brush = Brush.verticalGradient(
                                colors = listOf(SoftLavender, PureWhite)
                            )
                        )
                        .padding(22.dp)
                ) {
                    WawitappIsotype(size = 88.dp)

                    Spacer(modifier = Modifier.height(14.dp))

                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.Center
                    ) {
                        WawitappWordmarkGlyphs.forEach { drawableRes ->
                            WawitappGlyphImage(
                                drawableRes = drawableRes,
                                letterHeight = 34.dp,
                                tintColor = CharcoalText
                            )
                        }
                    }

                    Spacer(modifier = Modifier.height(8.dp))

                    Text(
                        text = "La red social creada para madres y padres maravillosos",
                        style = MaterialTheme.typography.titleMedium.copy(
                            color = BabyLavenderDark,
                            fontWeight = FontWeight.Bold
                        ),
                        textAlign = TextAlign.Center
                    )

                    Spacer(modifier = Modifier.height(12.dp))

                    FlowRow(
                        horizontalArrangement = Arrangement.spacedBy(8.dp, Alignment.CenterHorizontally),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        AboutBadge("👶 Crianza 0 a 3 años")
                        AboutBadge("💜 100% Gratuita")
                    }
                }
            }

            // 1. ¿Qué es Wawitapp?
            AboutInfoCard(
                icon = Icons.Default.Favorite,
                title = "¿Qué es Wawitapp?",
                description = "Wawitapp es una red social cercana, cálida y solidaria pensada exclusivamente para madres y padres maravillosos con hijos de 0 a 3 años.\n\nNacimos con el propósito de que ninguna familia se sienta sola durante los primeros años de crianza: un espacio seguro, empático y estrictamente sin fines de lucro donde compartir experiencias reales, resolver dudas cotidianas, descubrir recursos para tu bebé y construir tribu en tu propia ciudad."
            )

            // 2. Todo lo que ofrece nuestra Comunidad
            WawitappCard(
                containerColor = PureWhite,
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(18.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Text(
                        text = "¿Qué encontrarás en Wawitapp?",
                        style = MaterialTheme.typography.titleLarge.copy(
                            fontWeight = FontWeight.Bold,
                            color = CharcoalText
                        )
                    )

                    AboutPillarItem(
                        icon = Icons.Default.Groups,
                        title = "Muro de la Comunidad y Consejos",
                        description = "Comparte tu día a día, celebra los primeros pasos de tu peque y recibe el apoyo inmediato de otras madres y padres que están viviendo tu misma etapa."
                    )

                    HorizontalDivider(color = UltraLightGray)

                    AboutPillarItem(
                        icon = Icons.Default.Forum,
                        title = "Foros de Apoyo y Recetario Infantil",
                        description = "Explora espacios temáticos sobre Alimentación Complementaria (BLW y papillas), Rutinas y Regresiones de Sueño, y Estimulación Temprana. Vota las respuestas más útiles y fija tus recetas favoritas en tu perfil."
                    )

                    HorizontalDivider(color = UltraLightGray)

                    AboutPillarItem(
                        icon = Icons.Default.ChatBubble,
                        title = "Conexión y Chat entre Familias",
                        description = "Habla directamente con familias de tu barrio o municipio para intercambiar recomendaciones locales o coordinar entregas en mano."
                    )

                    HorizontalDivider(color = UltraLightGray)

                    AboutPillarItem(
                        icon = Icons.Default.VolunteerActivism,
                        title = "Economía Circular Solidaria",
                        description = "Los bebés crecen muy rápido: aquí puedes dar una segunda vida a ropa, pañales, juguetes o cunas ofreciéndolos gratuitamente a otras familias que los necesiten."
                    )
                }
            }

            // 3. Nuestra Regla Clave (Ciclo de 0 a 3 años)
            AboutInfoCard(
                icon = Icons.Default.VerifiedUser,
                title = "Nuestra Regla Clave (0 a 3 años)",
                description = "Para proteger el espíritu de ayuda hacia quienes acaban de iniciar la aventura de ser padres, Wawitapp adapta tu perfil según la edad de tu bebé:\n\n• Modo Activo (< 36 meses): Acceso completo a foros, muro social, chat, publicación y solicitud de artículos donados.\n• Modo Histórico (≥ 36 meses): Al cumplir el niño los 3 años, el perfil pasa automáticamente a modo 'Histórico'. Se desactiva la opción de solicitar donaciones para priorizar a nuevos padres primerizos, pero podrás seguir compartiendo toda tu experiencia en los foros y donando artículos a otras familias."
            )

            // 4. Familias de tu Ciudad
            AboutInfoCard(
                icon = Icons.Default.LocationOn,
                title = "Conexión en tu Ciudad",
                description = "Al elegir tu ciudad o municipio creas lazos con familias cercanas que comparten tus mismas inquietudes, facilitando el apoyo mutuo diario y el intercambio solidario en tu zona."
            )

            // 5. Valores de Convivencia
            AboutInfoCard(
                icon = Icons.Default.Handshake,
                title = "Nuestros Valores de Convivencia",
                description = "• Empatía y respeto: Cada familia y cada bebé tiene su propio ritmo; fomentamos consejos constructivos y libres de juicios.\n• Cero comercio: Todo en Wawitapp es 100% gratuito. No se permite la venta ni el intercambio monetario.\n• Comunidad real: Cuidamos entre todos un entorno cálido para madres y padres maravillosos."
            )

            Spacer(modifier = Modifier.height(6.dp))
        }
    }
}

@Composable
private fun AboutBadge(text: String) {
    Surface(
        color = PureWhite,
        shape = RoundedCornerShape(50),
        shadowElevation = 1.dp
    ) {
        Text(
            text = text,
            color = BabyLavenderDark,
            fontSize = 12.sp,
            fontWeight = FontWeight.SemiBold,
            modifier = Modifier.padding(horizontal = 12.dp, vertical = 5.dp)
        )
    }
}

@Composable
private fun AboutPillarItem(
    icon: ImageVector,
    title: String,
    description: String
) {
    Row(
        verticalAlignment = Alignment.Top,
        modifier = Modifier.fillMaxWidth()
    ) {
        Surface(
            shape = RoundedCornerShape(12.dp),
            color = SoftLavender,
            modifier = Modifier.size(38.dp)
        ) {
            Icon(
                imageVector = icon,
                contentDescription = null,
                tint = BabyLavenderDark,
                modifier = Modifier.padding(8.dp)
            )
        }
        Spacer(modifier = Modifier.width(12.dp))
        Column(modifier = Modifier.weight(1f)) {
            Text(
                text = title,
                style = MaterialTheme.typography.titleMedium.copy(
                    fontWeight = FontWeight.Bold,
                    color = CharcoalText
                )
            )
            Spacer(modifier = Modifier.height(3.dp))
            Text(
                text = description,
                style = MaterialTheme.typography.bodyMedium.copy(
                    color = SecondaryGrayText
                )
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
                    color = BabyLavender.copy(alpha = 0.22f),
                    modifier = Modifier.size(38.dp)
                ) {
                    Icon(
                        imageVector = icon,
                        contentDescription = null,
                        tint = BabyLavenderDark,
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
