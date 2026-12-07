package uz.bilaldev.rund

import android.content.Intent
import android.net.Uri
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.animation.core.*
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.text.selection.LocalTextSelectionColors
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.delay

private val RundGreen = Color(0xFF22FF88)
private val RundBg = Color(0xFF070E0A)
private val RundDim = Color(0xFF5A9472)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            MaterialTheme {
                ComingSoonScreen()
            }
        }
    }
}

@Composable
private fun ComingSoonScreen() {
    val context = LocalContext.current
    val siteUrl = stringResource(id = R.string.site_url)

    // Typewriter effect for the headline.
    val headline = stringResource(id = R.string.coming_soon)
    var visibleChars by remember { mutableStateOf(0) }
    LaunchedEffect(headline) {
        visibleChars = 0
        for (i in 1..headline.length) {
            visibleChars = i
            delay(90)
        }
    }

    // Blinking terminal cursor.
    val infinite = rememberInfiniteTransition(label = "cursor")
    val cursorAlpha by infinite.animateFloat(
        initialValue = 1f,
        targetValue = 0f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 500, easing = LinearEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "cursorAlpha"
    )

    // Slow pulsing status dot.
    val pulseAlpha by infinite.animateFloat(
        initialValue = 1f,
        targetValue = 0.3f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 900, easing = LinearEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "pulseAlpha"
    )

    Surface(modifier = Modifier.fillMaxSize(), color = RundBg) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(horizontal = 32.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center
        ) {
            // terminal window chrome
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(Color(0xFF0D1812))
                    .padding(horizontal = 14.dp, vertical = 10.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Dot(Color(0xFFFF5F56))
                Spacer(Modifier.width(6.dp))
                Dot(Color(0xFFFFBD2E))
                Spacer(Modifier.width(6.dp))
                Dot(RundGreen)
                Spacer(Modifier.width(10.dp))
                Text(
                    "rund@android:~",
                    color = RundDim,
                    fontFamily = FontFamily.Monospace,
                    fontSize = 12.sp
                )
            }

            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(Color(0xFF0B1510))
                    .padding(20.dp)
            ) {
                Row {
                    Text(
                        text = headline.take(visibleChars),
                        color = RundGreen,
                        fontFamily = FontFamily.Monospace,
                        fontWeight = FontWeight.Bold,
                        fontSize = 30.sp,
                        letterSpacing = 2.sp
                    )
                    if (visibleChars >= headline.length) {
                        Text(
                            text = " ▌",
                            color = RundGreen,
                            fontFamily = FontFamily.Monospace,
                            fontSize = 30.sp,
                            modifier = Modifier.alpha(cursorAlpha)
                        )
                    }
                }

                Spacer(Modifier.height(18.dp))

                Text(
                    text = stringResource(id = R.string.tagline),
                    color = Color(0xFFD7FFE6),
                    fontFamily = FontFamily.Monospace,
                    fontSize = 15.sp,
                    lineHeight = 22.sp
                )

                Spacer(Modifier.height(20.dp))

                Row(verticalAlignment = Alignment.CenterVertically) {
                    Box(
                        modifier = Modifier
                            .size(8.dp)
                            .alpha(pulseAlpha)
                            .background(RundGreen, shape = androidx.compose.foundation.shape.CircleShape)
                    )
                    Spacer(Modifier.width(8.dp))
                    Text(
                        text = stringResource(id = R.string.status_line),
                        color = RundDim,
                        fontFamily = FontFamily.Monospace,
                        fontSize = 13.sp
                    )
                }
            }

            Spacer(Modifier.height(48.dp))

            Text(
                text = stringResource(id = R.string.powered_by),
                color = RundDim,
                fontFamily = FontFamily.Monospace,
                fontSize = 13.sp,
                textAlign = TextAlign.Center,
                textDecoration = androidx.compose.ui.text.style.TextDecoration.Underline,
                modifier = Modifier.clickable {
                    context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(siteUrl)))
                }
            )
        }
    }
}

@Composable
private fun Dot(color: Color) {
    Box(
        modifier = Modifier
            .size(10.dp)
            .background(color, shape = androidx.compose.foundation.shape.CircleShape)
    )
}
