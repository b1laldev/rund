package rund.uz

import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.Manifest
import android.content.pm.PackageManager
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.ContextCompat
import androidx.compose.animation.core.*
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.selection.LocalTextSelectionColors
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.journeyapps.barcodescanner.ScanContract
import com.journeyapps.barcodescanner.ScanOptions
import kotlinx.coroutines.launch

private val RundGreen = Color(0xFF22FF88)
private val RundBg = Color(0xFF070E0A)
private val RundDim = Color(0xFF5A9472)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            MaterialTheme {
                var paired by remember { mutableStateOf(getPairedDevice(this@MainActivity)) }
                if (paired != null) {
                    ConnectedScreen(device = paired!!, onUnpair = {
                        clearPairedDevice(this@MainActivity)
                        paired = null
                    })
                } else {
                    PairScreen(onPaired = { device ->
                        savePairedDevice(this@MainActivity, device)
                        paired = device
                    })
                }
            }
        }
    }
}

@Composable
private fun TerminalWindow(
    modifier: Modifier = Modifier,
    content: @Composable ColumnScope.() -> Unit
) {
    Column(modifier = modifier.fillMaxWidth()) {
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
                .padding(20.dp),
            content = content
        )
    }
}

@Composable
private fun PairScreen(onPaired: (PairedDevice) -> Unit) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()

    var code by remember { mutableStateOf("") }
    var loading by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }

    val scanLauncher = rememberLauncherForActivityResult(ScanContract()) { result ->
        val scanned = result.contents ?: return@rememberLauncherForActivityResult
        error = null
        loading = true
        scope.launch {
            when (val outcome = confirmPairing(scanned)) {
                is PairingOutcome.Success -> onPaired(outcome.device)
                is PairingOutcome.Failure -> error = outcome.message
            }
            loading = false
        }
    }

    val cameraPermissionLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { granted ->
        if (granted) {
            scanLauncher.launch(
                ScanOptions()
                    .setDesiredBarcodeFormats(ScanOptions.QR_CODE)
                    .setPrompt("Scan RunD pairing QR code")
                    .setBeepEnabled(false)
            )
        } else {
            error = "Camera permission is required to scan the QR code. Enter the 5-digit code instead, or allow camera access in system settings."
        }
    }

    fun launchScanner() {
        error = null
        val hasCameraPermission = ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.CAMERA
        ) == PackageManager.PERMISSION_GRANTED

        if (hasCameraPermission) {
            scanLauncher.launch(
                ScanOptions()
                    .setDesiredBarcodeFormats(ScanOptions.QR_CODE)
                    .setPrompt("Scan RunD pairing QR code")
                    .setBeepEnabled(false)
            )
        } else {
            cameraPermissionLauncher.launch(Manifest.permission.CAMERA)
        }
    }

    Surface(modifier = Modifier.fillMaxSize(), color = RundBg) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(horizontal = 32.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center
        ) {
            TerminalWindow {
                Text(
                    text = "PAIR THIS DEVICE",
                    color = RundGreen,
                    fontFamily = FontFamily.Monospace,
                    fontWeight = FontWeight.Bold,
                    fontSize = 26.sp,
                    letterSpacing = 1.sp
                )

                Spacer(Modifier.height(14.dp))

                Text(
                    text = "Open the RunD web dashboard, then scan the QR code or enter its 5-digit code below.",
                    color = Color(0xFFD7FFE6),
                    fontFamily = FontFamily.Monospace,
                    fontSize = 14.sp,
                    lineHeight = 20.sp
                )

                Spacer(Modifier.height(24.dp))

                Button(
                    onClick = { launchScanner() },
                    modifier = Modifier.fillMaxWidth(),
                    enabled = !loading,
                    colors = ButtonDefaults.buttonColors(containerColor = RundGreen, contentColor = RundBg)
                ) {
                    Text("Scan QR code", fontFamily = FontFamily.Monospace, fontWeight = FontWeight.Bold)
                }

                Spacer(Modifier.height(16.dp))

                Text(
                    text = "or enter code",
                    color = RundDim,
                    fontFamily = FontFamily.Monospace,
                    fontSize = 12.sp
                )

                Spacer(Modifier.height(8.dp))

                OutlinedTextField(
                    value = code,
                    onValueChange = { if (it.length <= 5 && it.all(Char::isDigit)) code = it },
                    modifier = Modifier.fillMaxWidth(),
                    enabled = !loading,
                    textStyle = androidx.compose.ui.text.TextStyle(
                        fontFamily = FontFamily.Monospace,
                        fontSize = 22.sp,
                        letterSpacing = 6.sp,
                        textAlign = TextAlign.Center,
                        color = RundGreen
                    ),
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword),
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = RundGreen,
                        unfocusedBorderColor = RundDim
                    )
                )

                Spacer(Modifier.height(16.dp))

                TextButton(
                    onClick = {
                        error = null
                        loading = true
                        scope.launch {
                            when (val outcome = confirmPairing(code)) {
                                is PairingOutcome.Success -> onPaired(outcome.device)
                                is PairingOutcome.Failure -> error = outcome.message
                            }
                            loading = false
                        }
                    },
                    modifier = Modifier.fillMaxWidth(),
                    enabled = !loading && code.length == 5
                ) {
                    Text(
                        if (loading) "Connecting…" else "Connect",
                        color = RundGreen,
                        fontFamily = FontFamily.Monospace
                    )
                }

                error?.let {
                    Spacer(Modifier.height(8.dp))
                    Text(it, color = Color(0xFFFF6B6B), fontFamily = FontFamily.Monospace, fontSize = 12.sp)
                }
            }

            Spacer(Modifier.height(32.dp))

            PoweredByFooter(context = context)
        }
    }
}

@Composable
private fun ConnectedScreen(device: PairedDevice, onUnpair: () -> Unit) {
    val context = LocalContext.current
    val infinite = rememberInfiniteTransition(label = "pulse")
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
            TerminalWindow {
                Text(
                    text = "DEVICE CONNECTED",
                    color = RundGreen,
                    fontFamily = FontFamily.Monospace,
                    fontWeight = FontWeight.Bold,
                    fontSize = 26.sp,
                    letterSpacing = 1.sp
                )

                Spacer(Modifier.height(14.dp))

                Row(verticalAlignment = Alignment.CenterVertically) {
                    Box(
                        modifier = Modifier
                            .size(8.dp)
                            .alpha(pulseAlpha)
                            .background(RundGreen, shape = androidx.compose.foundation.shape.CircleShape)
                    )
                    Spacer(Modifier.width(8.dp))
                    Text(
                        text = "This phone is paired with the RunD dashboard.",
                        color = RundDim,
                        fontFamily = FontFamily.Monospace,
                        fontSize = 13.sp
                    )
                }

                Spacer(Modifier.height(16.dp))

                Text(
                    text = "id: ${device.deviceId}",
                    color = Color(0xFFD7FFE6),
                    fontFamily = FontFamily.Monospace,
                    fontSize = 11.sp
                )

                Spacer(Modifier.height(20.dp))

                TextButton(onClick = onUnpair, modifier = Modifier.fillMaxWidth()) {
                    Text("Unpair this device", color = RundDim, fontFamily = FontFamily.Monospace)
                }
            }

            Spacer(Modifier.height(32.dp))

            PoweredByFooter(context = context)
        }
    }
}

@Composable
private fun PoweredByFooter(context: android.content.Context) {
    val siteUrl = stringResource(id = R.string.site_url)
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

@Composable
private fun Dot(color: Color) {
    Box(
        modifier = Modifier
            .size(10.dp)
            .background(color, shape = androidx.compose.foundation.shape.CircleShape)
    )
}
