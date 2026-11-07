package com.wawitapp.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Bolt
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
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
import com.wawitapp.ui.theme.WawitappIsotype
import com.wawitapp.ui.theme.WawitappOutlinedButton
import com.wawitapp.ui.theme.WawitappPrimaryButton

@Composable
fun WelcomeScreen(
    onNavigateToLogin: () -> Unit,
    onNavigateToRegister: () -> Unit,
    onNavigateToAbout: () -> Unit,
    onQuickLocalAccess: () -> Unit
) {
    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(
                brush = Brush.verticalGradient(
                    colors = listOf(
                        SoftLavender.copy(alpha = 0.85f),
                        PureWhite,
                        PureWhite
                    )
                )
            )
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(horizontal = 28.dp, vertical = 36.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.SpaceBetween
        ) {
            // Badge superior estilo iOS
            Surface(
                color = PureWhite.copy(alpha = 0.85f),
                shape = RoundedCornerShape(50),
                shadowElevation = 1.dp
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier.padding(horizontal = 14.dp, vertical = 7.dp)
                ) {
                    Icon(
                        imageVector = Icons.Default.Favorite,
                        contentDescription = null,
                        tint = BabyLavender,
                        modifier = Modifier.size(15.dp)
                    )
                    Spacer(modifier = Modifier.width(6.dp))
                    Text(
                        text = "100% Gratuita · Sin GPS · 0 a 3 años",
                        style = MaterialTheme.typography.bodySmall.copy(
                            color = BabyLavenderDark,
                            fontWeight = FontWeight.SemiBold
                        )
                    )
                }
            }

            // Bloque central con Imagotipo Grande (195.dp) sin círculo blanco
            Column(
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                WawitappIsotype(size = 195.dp)

                Spacer(modifier = Modifier.height(24.dp))

                Text(
                    text = "Wawitapp",
                    style = MaterialTheme.typography.displayLarge.copy(
                        fontSize = 36.sp,
                        fontWeight = FontWeight.Bold,
                        letterSpacing = (-0.9).sp,
                        color = CharcoalText
                    )
                )

                Spacer(modifier = Modifier.height(12.dp))

                Text(
                    text = "La red de apoyo para padres primerizos. Regístrate y accede a donaciones de la comunidad de forma 100% gratuita.",
                    style = MaterialTheme.typography.bodyLarge.copy(
                        color = SecondaryGrayText,
                        lineHeight = 23.sp
                    ),
                    textAlign = TextAlign.Center,
                    modifier = Modifier.padding(horizontal = 6.dp)
                )
            }

            // Botones de acción inferiores estilo iPhone
            Column(
                horizontalAlignment = Alignment.CenterHorizontally,
                modifier = Modifier.fillMaxWidth()
            ) {
                WawitappPrimaryButton(
                    text = "INGRESAR",
                    onClick = onNavigateToLogin
                )

                Spacer(modifier = Modifier.height(12.dp))

                WawitappOutlinedButton(
                    text = "REGISTRARSE",
                    onClick = onNavigateToRegister
                )

                Spacer(modifier = Modifier.height(14.dp))

                // Acceso rápido local con 1 toque para probar toda la app sin configurar Supabase aún
                Surface(
                    onClick = onQuickLocalAccess,
                    color = SoftLavender,
                    shape = RoundedCornerShape(50),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.Center,
                        modifier = Modifier.padding(vertical = 12.dp, horizontal = 16.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Default.Bolt,
                            contentDescription = null,
                            tint = BabyLavenderDark,
                            modifier = Modifier.size(18.dp)
                        )
                        Spacer(modifier = Modifier.width(6.dp))
                        Text(
                            text = "Explorar en Modo Local (Sin registro)",
                            style = MaterialTheme.typography.bodyMedium.copy(
                                color = BabyLavenderDark,
                                fontWeight = FontWeight.SemiBold
                            )
                        )
                    }
                }

                Spacer(modifier = Modifier.height(18.dp))

                Text(
                    text = "Sobre Wawitapp.",
                    style = MaterialTheme.typography.bodyMedium.copy(
                        color = BabyLavenderDark,
                        fontWeight = FontWeight.SemiBold
                    ),
                    modifier = Modifier
                        .clickable(onClick = onNavigateToAbout)
                        .padding(6.dp)
                )
            }
        }
    }
}
