using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Globalization;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Net;
using System.Reflection;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Win32;

static class Lieux
{
    static readonly string Banc = Environment.GetEnvironmentVariable("FELTRO_BANC");
    static string Dossier(Environment.SpecialFolder d, string essai) { return Banc == null ? Environment.GetFolderPath(d) : Directory.CreateDirectory(Path.Combine(Banc, essai)).FullName; }
    public static readonly string Moi = Assembly.GetExecutingAssembly().Location;
    public static readonly string Donnees = Path.Combine(Dossier(Environment.SpecialFolder.MyDocuments, "documents"), "Feltro");
    public static readonly string Partitions = Path.Combine(Donnees, "Partitions");
    public static readonly string Progression = Path.Combine(Donnees, "progression.json");
    public static readonly string Programme = Path.Combine(Dossier(Environment.SpecialFolder.LocalApplicationData, "local"), "Programs", "Feltro");
    public static readonly string Installe = Path.Combine(Programme, "Feltro.exe");
    public static readonly string Bureau = Path.Combine(Dossier(Environment.SpecialFolder.DesktopDirectory, "bureau"), "Feltro.lnk");
    public static readonly string Menu = Path.Combine(Dossier(Environment.SpecialFolder.Programs, "menu"), "Feltro.lnk");
    public static readonly string Classes = Banc == null ? @"Software\Classes" : @"Software\FeltroBanc\Classes";
    public static readonly string Retrait = Banc == null ? @"Software\Microsoft\Windows\CurrentVersion\Uninstall\Feltro" : @"Software\FeltroBanc\Uninstall";
    public static readonly string Signal = Banc == null ? @"Local\FeltroQuitter" : @"Local\FeltroQuitterBanc";
    public static readonly int Port = Banc == null ? 5189 : 5320;
    public static readonly bool Essai = Banc != null;
}

static class Textes
{
    static readonly bool Fr = CultureInfo.CurrentUICulture.TwoLetterISOLanguageName == "fr";
    public static string T(string fr, string en) { return Fr ? fr : en; }
}

class Serveur
{
    static readonly Regex Formats = new Regex(@"\.(mid|midi|musicxml|xml|mxl)$", RegexOptions.IgnoreCase);
    static readonly Regex Reserves = new Regex(@"^(con|prn|aux|nul|com\d|lpt\d)(\.|$)", RegexOptions.IgnoreCase);
    static readonly Dictionary<string, string> Types = new Dictionary<string, string> {
        { ".html", "text/html; charset=utf-8" }, { ".css", "text/css; charset=utf-8" }, { ".js", "text/javascript; charset=utf-8" }, { ".mjs", "text/javascript; charset=utf-8" },
        { ".json", "application/json; charset=utf-8" }, { ".mp3", "audio/mpeg" }, { ".svg", "image/svg+xml" }, { ".png", "image/png" }, { ".woff2", "font/woff2" }, { ".txt", "text/plain; charset=utf-8" } };
    const int Limite = 20000000;

    readonly HttpListener ecoute = new HttpListener();
    readonly ZipArchive site = new ZipArchive(Assembly.GetExecutingAssembly().GetManifestResourceStream("site.zip"), ZipArchiveMode.Read);
    readonly Dictionary<string, byte[]> memoire = new Dictionary<string, byte[]>();
    readonly object verrouSite = new object(), verrouDisque = new object();
    int pages;
    DateTime vide = DateTime.UtcNow.AddSeconds(90);
    public int Port { get; private set; }

    public bool Demarrer(int port)
    {
        ecoute.Prefixes.Add("http://localhost:" + port + "/");
        try { ecoute.Start(); } catch (HttpListenerException) { return false; }
        Port = port;
        Directory.CreateDirectory(Lieux.Partitions);
        new Thread(Accueillir) { IsBackground = true }.Start();
        return true;
    }
    public void Attendre()
    {
        while (true)
        {
            Thread.Sleep(1000);
            if (Thread.VolatileRead(ref pages) == 0 && DateTime.UtcNow > vide) return;
        }
    }
    void Accueillir()
    {
        while (true)
        {
            HttpListenerContext c;
            try { c = ecoute.GetContext(); } catch { return; }
            if (c.Request.RawUrl.StartsWith("/api/vie")) new Thread(() => Veiller(c)) { IsBackground = true }.Start();
            else ThreadPool.QueueUserWorkItem(_ => Repondre(c));
        }
    }
    void Veiller(HttpListenerContext c)
    {
        Interlocked.Increment(ref pages);
        try
        {
            c.Response.ContentType = "text/event-stream";
            c.Response.Headers["Cache-Control"] = "no-store";
            c.Response.SendChunked = true;
            var battement = Encoding.ASCII.GetBytes(":\n\n");
            while (true) { c.Response.OutputStream.Write(battement, 0, battement.Length); c.Response.OutputStream.Flush(); Thread.Sleep(3000); }
        }
        catch { }
        vide = DateTime.UtcNow.AddSeconds(20);
        Interlocked.Decrement(ref pages);
    }
    void Repondre(HttpListenerContext c)
    {
        try
        {
            try { Traiter(c); }
            catch (Exception e) { Json(c, 500, new Dictionary<string, object> { { "erreur", e.Message } }); }
        }
        catch { }
    }
    static void Envoyer(HttpListenerContext c, int code, string type, byte[] corps)
    {
        c.Response.StatusCode = code;
        c.Response.ContentType = type;
        c.Response.Headers["Cache-Control"] = "no-cache";
        c.Response.Headers["X-Content-Type-Options"] = "nosniff";
        c.Response.Headers["X-Frame-Options"] = "DENY";
        c.Response.ContentLength64 = corps.Length;
        c.Response.OutputStream.Write(corps, 0, corps.Length);
        c.Response.Close();
    }
    static readonly JavaScriptSerializer Serie = new JavaScriptSerializer { MaxJsonLength = int.MaxValue, RecursionLimit = 200 };
    static void Json(HttpListenerContext c, int code, object data) { Envoyer(c, code, Types[".json"], Encoding.UTF8.GetBytes(Serie.Serialize(data))); }
    static byte[] Corps(HttpListenerContext c)
    {
        using (var m = new MemoryStream())
        {
            var tampon = new byte[65536];
            for (int n; (n = c.Request.InputStream.Read(tampon, 0, tampon.Length)) > 0;)
            {
                if (m.Length + n > Limite) return null;
                m.Write(tampon, 0, n);
            }
            return m.ToArray();
        }
    }
    static bool Convient(string nom) { return nom.Length <= 180 && Formats.IsMatch(nom) && !Reserves.IsMatch(nom) && nom.IndexOfAny(Path.GetInvalidFileNameChars()) < 0; }
    public static string Ranger(string nom, byte[] corps)
    {
        Directory.CreateDirectory(Lieux.Partitions);
        var libre = nom;
        for (var i = 2; File.Exists(Path.Combine(Lieux.Partitions, libre)) && !File.ReadAllBytes(Path.Combine(Lieux.Partitions, libre)).SequenceEqual(corps); i++)
            libre = Path.GetFileNameWithoutExtension(nom) + " (" + i + ")" + Path.GetExtension(nom);
        libre = Directory.GetFiles(Lieux.Partitions).Select(Path.GetFileName).FirstOrDefault(f => string.Equals(f, libre, StringComparison.OrdinalIgnoreCase)) ?? libre;
        File.WriteAllBytes(Path.Combine(Lieux.Partitions, libre), corps);
        return libre;
    }
    void Traiter(HttpListenerContext c)
    {
        var q = c.Request;
        var hote = "localhost:" + Port;
        if (q.UserHostName != hote) { Json(c, 403, "hôte refusé"); return; }
        var origine = q.Headers["Origin"];
        if (q.HttpMethod != "GET" && origine != "http://" + hote) { Json(c, 403, "origine refusée"); return; }
        var url = Uri.UnescapeDataString(q.RawUrl.Split('?')[0]);
        const string P = "/api/partitions/", L = "/partitions/";

        if (url == "/api/feltro") { Json(c, 200, "feltro"); return; }
        if (url == "/api/clavier")
        {
            string bloque = null;
            try
            {
                using (var r = new System.Management.ManagementObjectSearcher("SELECT Name FROM Win32_PnPEntity WHERE PNPClass='MEDIA' AND ConfigManagerErrorCode<>0 AND Present=TRUE"))
                    foreach (var o in r.Get()) { bloque = Convert.ToString(o["Name"]); break; }
            }
            catch (Exception) { }
            Json(c, 200, new { bloque });
            return;
        }
        if (url == "/api/partitions" && q.HttpMethod == "GET") { Json(c, 200, Directory.GetFiles(Lieux.Partitions).Select(Path.GetFileName).Where(Convient).ToArray()); return; }
        if (url.StartsWith(P))
        {
            var nom = url.Substring(P.Length);
            if (!Convient(nom)) { Json(c, 415, new Dictionary<string, object> { { "erreur", Textes.T("Nom ou format de fichier non pris en charge.", "Unsupported file name or format.") } }); return; }
            if (q.HttpMethod == "PUT")
            {
                var corps = Corps(c);
                if (corps == null) { Json(c, 413, new Dictionary<string, object> { { "erreur", Textes.T("Fichier trop gros (20 Mo au maximum).", "File too large (20 MB at most).") } }); return; }
                lock (verrouDisque) Json(c, 200, new Dictionary<string, object> { { "nom", Ranger(nom, corps) } });
                return;
            }
            if (q.HttpMethod == "DELETE") { lock (verrouDisque) File.Delete(Path.Combine(Lieux.Partitions, nom)); Json(c, 200, true); return; }
        }
        if (url.StartsWith(L))
        {
            var nom = url.Substring(L.Length);
            if (Convient(nom) && File.Exists(Path.Combine(Lieux.Partitions, nom))) Envoyer(c, 200, "application/octet-stream", File.ReadAllBytes(Path.Combine(Lieux.Partitions, nom)));
            else Json(c, 404, "introuvable");
            return;
        }
        if (url == "/api/progression" && q.HttpMethod == "GET")
        {
            lock (verrouDisque) Envoyer(c, 200, Types[".json"], Lire());
            return;
        }
        if (url == "/api/progression" && q.HttpMethod == "PUT")
        {
            var corps = Corps(c);
            if (corps == null || !Valide(corps)) { Json(c, 400, "données refusées"); return; }
            lock (verrouDisque)
            {
                var neuf = Lieux.Progression + ".neuf";
                File.WriteAllBytes(neuf, corps);
                if (File.Exists(Lieux.Progression)) File.Replace(neuf, Lieux.Progression, Lieux.Progression + ".avant"); else File.Move(neuf, Lieux.Progression);
            }
            Json(c, 200, true);
            return;
        }
        if (q.HttpMethod != "GET") { Json(c, 405, "méthode refusée"); return; }
        var fichier = url == "/" ? "index.html" : url.Substring(1);
        var octets = DuSite(fichier);
        string type;
        if (octets == null) { Json(c, 404, "introuvable"); return; }
        Envoyer(c, 200, Types.TryGetValue(Path.GetExtension(fichier).ToLowerInvariant(), out type) ? type : "application/octet-stream", octets);
    }
    static bool Valide(byte[] corps) { try { return Serie.DeserializeObject(Encoding.UTF8.GetString(corps)) is Dictionary<string, object>; } catch { return false; } }
    static byte[] Lire()
    {
        foreach (var f in new[] { Lieux.Progression, Lieux.Progression + ".avant" })
            if (File.Exists(f)) { var o = File.ReadAllBytes(f); if (Valide(o)) return o; }
        return Encoding.UTF8.GetBytes("{}");
    }
    byte[] DuSite(string nom)
    {
        lock (verrouSite)
        {
            byte[] o;
            if (memoire.TryGetValue(nom, out o)) return o;
            var remplace = Path.Combine(Lieux.Donnees, "Verovio", Path.GetFileName(nom));
            if ((nom == "vendor/verovio/verovio.mjs" || nom == "vendor/verovio/verovio-module.mjs") && File.Exists(remplace)) return memoire[nom] = File.ReadAllBytes(remplace);
            var e = site.GetEntry(nom);
            if (e == null) return null;
            using (var s = e.Open()) using (var m = new MemoryStream()) { s.CopyTo(m); return memoire[nom] = m.ToArray(); }
        }
    }
}

class Accueil : Form
{
    public bool Installer;
    public readonly CheckBox Raccourci = new CheckBox();
    public Accueil(bool miseAJour)
    {
        var e = Densite() / 96f;
        Func<int, int> k = n => (int)Math.Round(n * e);
        Text = "Feltro";
        Icon = Icon.ExtractAssociatedIcon(Lieux.Moi);
        BackColor = Color.FromArgb(0x17, 0x13, 0x14);
        ForeColor = Color.FromArgb(0xF6, 0xF1, 0xEA);
        FormBorderStyle = FormBorderStyle.FixedDialog;
        MaximizeBox = false;
        StartPosition = FormStartPosition.CenterScreen;
        ClientSize = new Size(k(460), k(300));
        Font = new Font("Segoe UI", 10f);
        Controls.Add(new Panel { BackColor = Color.FromArgb(0xA8, 0x1C, 0x38), Bounds = new Rectangle(0, 0, k(460), k(5)) });
        Controls.Add(new PictureBox { Image = new Icon(Icon, 48, 48).ToBitmap(), SizeMode = PictureBoxSizeMode.Zoom, Bounds = new Rectangle(k(30), k(32), k(48), k(48)) });
        Controls.Add(new Label { Text = "Feltro", Font = new Font("Georgia", 24f, FontStyle.Bold), Bounds = new Rectangle(k(90), k(30), k(330), k(52)), TextAlign = ContentAlignment.MiddleLeft });
        Controls.Add(new Label
        {
            Text = miseAJour ? Textes.T("Une version est déjà installée. Elle sera remplacée, tes morceaux et ta progression restent en place.", "A version is already installed. It will be replaced, your pieces and progress stay in place.")
                : Textes.T("Feltro s'installe pour toi seul, sans mot de passe administrateur. Tes morceaux seront dans Documents, dossier Feltro.", "Feltro installs for you only, no administrator password needed. Your pieces will be in Documents, in the Feltro folder."),
            Bounds = new Rectangle(k(30), k(98), k(400), k(66))
        });
        Raccourci.Text = Textes.T("Ajouter un raccourci sur le Bureau", "Add a shortcut to the desktop");
        Raccourci.Checked = true;
        Raccourci.Bounds = new Rectangle(k(30), k(172), k(400), k(28));
        Controls.Add(Raccourci);
        var oui = Bouton(miseAJour ? Textes.T("Mettre à jour", "Update") : Textes.T("Installer", "Install"), Color.FromArgb(0xF6, 0xF1, 0xEA), Color.FromArgb(0x17, 0x13, 0x14), new Rectangle(k(30), k(228), k(180), k(42)));
        var non = Bouton(Textes.T("Lancer sans installer", "Run without installing"), Color.FromArgb(0x30, 0x28, 0x2A), ForeColor, new Rectangle(k(222), k(228), k(208), k(42)));
        oui.Click += (s, a) => { Installer = true; DialogResult = DialogResult.OK; };
        non.Click += (s, a) => { DialogResult = DialogResult.OK; };
        AcceptButton = oui;
    }
    static float Densite() { using (var g = Graphics.FromHwnd(IntPtr.Zero)) return g.DpiX; }
    Button Bouton(string texte, Color fond, Color encre, Rectangle place)
    {
        var b = new Button { Text = texte, BackColor = fond, ForeColor = encre, Bounds = place, FlatStyle = FlatStyle.Flat, UseVisualStyleBackColor = false };
        b.FlatAppearance.BorderSize = 0;
        Controls.Add(b);
        return b;
    }
}

static class Programme
{
    static readonly string[] Extensions = { ".mxl", ".musicxml", ".mid", ".midi" };

    static bool Meme(string a, string b) { return string.Equals(Path.GetFullPath(a), Path.GetFullPath(b), StringComparison.OrdinalIgnoreCase); }

    static void Raccourci(string ou)
    {
        dynamic shell = Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell"));
        dynamic l = shell.CreateShortcut(ou);
        l.TargetPath = Lieux.Installe;
        l.WorkingDirectory = Lieux.Programme;
        l.Description = "Feltro";
        l.Save();
    }
    static void ArreterAncien()
    {
        EventWaitHandle s;
        if (!EventWaitHandle.TryOpenExisting(Lieux.Signal, out s)) return;
        s.Set();
        Thread.Sleep(1500);
    }
    static void Installer(bool bureau)
    {
        ArreterAncien();
        Directory.CreateDirectory(Lieux.Programme);
        for (var i = 0; ; i++)
        {
            try { File.Copy(Lieux.Moi, Lieux.Installe, true); break; }
            catch (IOException) { if (i == 5) throw; Thread.Sleep(700); }
        }
        Raccourci(Lieux.Menu);
        if (bureau) Raccourci(Lieux.Bureau);
        using (var k = Registry.CurrentUser.CreateSubKey(Lieux.Retrait))
        {
            k.SetValue("DisplayName", "Feltro");
            k.SetValue("DisplayVersion", Application.ProductVersion);
            k.SetValue("Publisher", "Feltro");
            k.SetValue("DisplayIcon", Lieux.Installe);
            k.SetValue("InstallLocation", Lieux.Programme);
            k.SetValue("UninstallString", "\"" + Lieux.Installe + "\" /desinstaller");
            k.SetValue("QuietUninstallString", "\"" + Lieux.Installe + "\" /desinstaller /silence");
            k.SetValue("EstimatedSize", (int)(new FileInfo(Lieux.Installe).Length / 1024), RegistryValueKind.DWord);
            k.SetValue("NoModify", 1, RegistryValueKind.DWord);
            k.SetValue("NoRepair", 1, RegistryValueKind.DWord);
        }
        using (var k = Registry.CurrentUser.CreateSubKey(Lieux.Classes + @"\Feltro.Partition"))
        {
            k.SetValue("", Textes.T("Partition Feltro", "Feltro score"));
            using (var i = k.CreateSubKey("DefaultIcon")) i.SetValue("", Lieux.Installe);
            using (var o = k.CreateSubKey(@"shell\open\command")) o.SetValue("", "\"" + Lieux.Installe + "\" \"%1\"");
        }
        foreach (var x in Extensions) using (var k = Registry.CurrentUser.CreateSubKey(Lieux.Classes + "\\" + x + @"\OpenWithProgids")) k.SetValue("Feltro.Partition", "");
    }
    static void Desinstaller(bool silence)
    {
        if (!silence && MessageBox.Show(Textes.T("Retirer Feltro de cet ordinateur ?\n\nTes morceaux et ta progression restent dans Documents, dossier Feltro.", "Remove Feltro from this computer?\n\nYour pieces and progress stay in Documents, in the Feltro folder."), "Feltro", MessageBoxButtons.YesNo, MessageBoxIcon.Question) != DialogResult.Yes) return;
        ArreterAncien();
        File.Delete(Lieux.Bureau);
        File.Delete(Lieux.Menu);
        Registry.CurrentUser.DeleteSubKeyTree(Lieux.Retrait, false);
        Registry.CurrentUser.DeleteSubKeyTree(Lieux.Classes + @"\Feltro.Partition", false);
        foreach (var x in Extensions) using (var k = Registry.CurrentUser.OpenSubKey(Lieux.Classes + "\\" + x + @"\OpenWithProgids", true)) if (k != null) k.DeleteValue("Feltro.Partition", false);
        if (!Meme(Lieux.Moi, Lieux.Installe)) { File.Delete(Lieux.Installe); return; }
        Process.Start(new ProcessStartInfo("cmd.exe", "/c ping -n 3 127.0.0.1 >nul & del \"" + Lieux.Installe + "\" & rmdir \"" + Lieux.Programme + "\"") { CreateNoWindow = true, UseShellExecute = false, WorkingDirectory = Path.GetTempPath() });
    }

    static string Chemin(string exe)
    {
        foreach (var racine in new[] { Registry.CurrentUser, Registry.LocalMachine })
            using (var k = racine.OpenSubKey(@"Software\Microsoft\Windows\CurrentVersion\App Paths\" + exe))
            {
                var f = k == null ? null : k.GetValue("") as string;
                if (f != null && File.Exists(f.Trim('"'))) return f.Trim('"');
            }
        return null;
    }
    static void Ouvrir(int port, string nom)
    {
        var adresse = "http://localhost:" + port + "/" + (nom == null ? "" : "?ouvrir=" + Uri.EscapeDataString(nom));
        if (Lieux.Essai) { File.WriteAllText(Path.Combine(Lieux.Donnees, "adresse.txt"), adresse); return; }
        var defaut = Registry.GetValue(@"HKEY_CURRENT_USER\Software\Microsoft\Windows\Shell\Associations\UrlAssociations\http\UserChoice", "ProgId", "") as string ?? "";
        var ordre = defaut.StartsWith("ChromeHTML") ? new[] { "chrome.exe", "msedge.exe" } : new[] { "msedge.exe", "chrome.exe" };
        var navigateur = ordre.Select(Chemin).FirstOrDefault(f => f != null);
        if (navigateur == null) Process.Start(adresse); else Process.Start(navigateur, "--app=\"" + adresse + "\" --start-maximized");
    }
    static bool Deja(int port)
    {
        try
        {
            var q = (HttpWebRequest)WebRequest.Create("http://localhost:" + port + "/api/feltro");
            q.Timeout = 700;
            q.Proxy = null;
            using (var r = new StreamReader(q.GetResponse().GetResponseStream())) return r.ReadToEnd() == "\"feltro\"";
        }
        catch { return false; }
    }
    static void Lancer(string fichier)
    {
        string nom = null;
        if (fichier != null && File.Exists(fichier) && Extensions.Contains(Path.GetExtension(fichier).ToLowerInvariant()) && new FileInfo(fichier).Length < 20000000)
            nom = Serveur.Ranger(Path.GetFileName(fichier), File.ReadAllBytes(fichier));
        for (var p = Lieux.Port; p < Lieux.Port + 10; p++)
        {
            var s = new Serveur();
            if (s.Demarrer(p))
            {
                bool neuf;
                var fin = new EventWaitHandle(false, EventResetMode.AutoReset, Lieux.Signal, out neuf);
                ThreadPool.RegisterWaitForSingleObject(fin, (o, t) => Environment.Exit(0), null, -1, true);
                Ouvrir(p, nom);
                s.Attendre();
                return;
            }
            if (Deja(p)) { Ouvrir(p, nom); return; }
        }
        MessageBox.Show(Textes.T("Feltro n'a pas trouvé de port libre. Redémarre l'ordinateur, puis relance Feltro.", "Feltro could not find a free port. Restart the computer, then start Feltro again."), "Feltro", MessageBoxButtons.OK, MessageBoxIcon.Warning);
    }

    [STAThread]
    static int Main(string[] args)
    {
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        try
        {
            var silence = args.Contains("/silence");
            if (args.Contains("/desinstaller")) { Desinstaller(silence); return 0; }
            if (args.Contains("/installer")) { Installer(!args.Contains("/sans-raccourci")); if (!silence) Process.Start(Lieux.Installe); return 0; }
            var fichier = args.FirstOrDefault(a => !a.StartsWith("/"));
            if (!Meme(Lieux.Moi, Lieux.Installe) && !args.Contains("/direct") && fichier == null)
            {
                var a = new Accueil(File.Exists(Lieux.Installe));
                if (a.ShowDialog() != DialogResult.OK) return 0;
                if (a.Installer) { Installer(a.Raccourci.Checked); Process.Start(Lieux.Installe); return 0; }
            }
            Lancer(fichier);
            return 0;
        }
        catch (Exception e)
        {
            if (!args.Contains("/silence")) MessageBox.Show(e.Message, "Feltro", MessageBoxButtons.OK, MessageBoxIcon.Error);
            return 1;
        }
    }
}
