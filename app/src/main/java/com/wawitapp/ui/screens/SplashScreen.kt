package com.wawitapp.ui.screens

import androidx.annotation.DrawableRes
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.wawitapp.R
import com.wawitapp.ui.theme.PureWhite
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

// Color lavanda exacto de la imagen de referencia (#C5A2E2)
private val ReferenceSplashLavender = Color(0xFFC5A2E2)

/**
 * Glifos exactos de la palabra "Wawitapp" (estilo redondeado tipo Wallapop de la imagen de referencia).
 */
val WawitappWordmarkGlyphs: List<Int> = listOf(
    R.drawable.wawitapp_letter_0, // W
    R.drawable.wawitapp_letter_1, // a
    R.drawable.wawitapp_letter_2, // w
    R.drawable.wawitapp_letter_3, // i
    R.drawable.wawitapp_letter_4, // t
    R.drawable.wawitapp_letter_5, // a
    R.drawable.wawitapp_letter_6, // p
    R.drawable.wawitapp_letter_7  // p
)

/**
 * Pantalla de carga (Splash) idéntica a la imagen de referencia:
 * - Fondo completo en lavanda suave (`#C5A2E2`).
 * - Emblema central del corazón y el bebé con entrada suave y pulso cálido.
 * - Logotipo tipográfico "Wawitapp" con el tipo de letra exacto de la imagen de referencia
 *   (estilo redondeado tipo Wallapop), animando cada letra una por una mientras carga la app.
 */
@Composable
fun SplashScreen(
    onSplashFinished: () -> Unit
) {
    val glyphs = WawitappWordmarkGlyphs

    // Animación de entrada del emblema del corazón + bebé
    val emblemScale = remember { Animatable(0.78f) }
    val emblemAlpha = remember { Animatable(0f) }

    // Pulso suave tipo latido familiar mientras carga
    val infiniteTransition = rememberInfiniteTransition(label = "heartbeat")
    val gentlePulse by infiniteTransition.animateFloat(
        initialValue = 1.0f,
        targetValue = 1.035f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 1100, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "emblemPulse"
    )

    // Animaciones individuales para cada una de las 8 letras de "Wawitapp"
    val letterAlphas = remember { glyphs.map { Animatable(0f) } }
    val letterScales = remember { glyphs.map { Animatable(0.45f) } }
    val letterOffsetsY = remember { glyphs.map { Animatable(22f) } }

    LaunchedEffect(Unit) {
        // 1. Aparece suavemente el emblema del corazón y el bebé
        launch {
            emblemAlpha.animateTo(
                targetValue = 1f,
                animationSpec = tween(durationMillis = 480, easing = FastOutSlowInEasing)
            )
        }
        launch {
            emblemScale.animateTo(
                targetValue = 1f,
                animationSpec = spring(
                    dampingRatio = Spring.DampingRatioMediumBouncy,
                    stiffness = Spring.StiffnessLow
                )
            )
        }

        delay(220)

        // 2. Cada letra del logotipo "Wawitapp" va apareciendo secuencialmente
        glyphs.indices.forEach { index ->
            launch {
                delay(index * 115L)
                launch {
                    letterAlphas[index].animateTo(
                        targetValue = 1f,
                        animationSpec = tween(durationMillis = 280, easing = FastOutSlowInEasing)
                    )
                }
                launch {
                    letterScales[index].animateTo(
                        targetValue = 1f,
                        animationSpec = spring(
                            dampingRatio = Spring.DampingRatioMediumBouncy,
                            stiffness = Spring.StiffnessMediumLow
                        )
                    )
                }
                launch {
                    letterOffsetsY[index].animateTo(
                        targetValue = 0f,
                        animationSpec = spring(
                            dampingRatio = Spring.DampingRatioNoBouncy,
                            stiffness = Spring.StiffnessMedium
                        )
                    )
                }
            }
        }

        delay(glyphs.size * 115L + 950L)
        onSplashFinished()
    }

    Box(
        contentAlignment = Alignment.Center,
        modifier = Modifier
            .fillMaxSize()
            .background(ReferenceSplashLavender)
    ) {
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center
        ) {
            // Emblema central del corazón con el bebé y el pin
            Image(
                painter = painterResource(id = R.drawable.wawitapp_splash_emblem),
                contentDescription = "Emblema de Wawitapp",
                contentScale = ContentScale.Fit,
                modifier = Modifier
                    .size(220.dp)
                    .graphicsLayer {
                        val combinedScale = emblemScale.value * gentlePulse
                        scaleX = combinedScale
                        scaleY = combinedScale
                        alpha = emblemAlpha.value
                    }
            )

            Spacer(modifier = Modifier.height(26.dp))

            // Palabra "Wawitapp" con el tipo de letra exacto de la referencia, animada letra por letra
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.Center
            ) {
                glyphs.forEachIndexed { index, drawableRes ->
                    WawitappGlyphImage(
                        drawableRes = drawableRes,
                        letterHeight = 58.dp,
                        tintColor = PureWhite,
                        modifier = Modifier.graphicsLayer {
                            alpha = letterAlphas[index].value
                            scaleX = letterScales[index].value
                            scaleY = letterScales[index].value
                            translationY = letterOffsetsY[index].value
                        }
                    )
                }
            }
        }
    }
}

/**
 * Renderiza un glifo individual del logotipo tipográfico oficial de Wawitapp
 * manteniendo su proporción exacta de línea base.
 */
@Composable
fun WawitappGlyphImage(
    @DrawableRes drawableRes: Int,
    letterHeight: Dp,
    tintColor: Color,
    modifier: Modifier = Modifier
) {
    Image(
        painter = painterResource(id = drawableRes),
        contentDescription = null,
        contentScale = ContentScale.FillHeight,
        colorFilter = ColorFilter.tint(tintColor),
        modifier = modifier.height(letterHeight)
    )
}
