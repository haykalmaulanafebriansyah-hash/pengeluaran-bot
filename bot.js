require("dotenv").config();

const { Telegraf } = require("telegraf");
const sqlite3 = require("sqlite3").verbose();

const bot = new Telegraf(process.env.BOT_TOKEN);

const db = new sqlite3.Database("./pengeluaran.db");
function formatRupiah(angka) {
  return "Rp" + angka.toLocaleString("id-ID");
}
db.run(`
CREATE TABLE IF NOT EXISTS pengeluaran (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tanggal TEXT,
  jumlah INTEGER,
  kategori TEXT
)
`);

bot.start((ctx) => {
  ctx.reply("Halo 👋 Kirim format:\n5000 makan");
});

 
bot.command("today", (ctx) => {
  const hariIni = new Date().toLocaleDateString("id-ID");

  db.get(
    "SELECT SUM(jumlah) AS total FROM pengeluaran WHERE tanggal = ?",
    [hariIni],
    (err, row) => {
      if (err) {
        return ctx.reply("Gagal ambil data");
      }

      ctx.reply(
        `📅 Pengeluaran hari ini:\n${formatRupiah(row.total || 0)}`
      );
    }
  );
});
bot.command("hapus", (ctx) => {
  const id = ctx.message.text.split(" ")[1];

  if (!id) {
    return ctx.reply("Contoh:\n/hapus 1");
  }

  db.run(
    "DELETE FROM pengeluaran WHERE rowid = ?",
    [id],
    function (err) {
      if (err) {
        return ctx.reply("Gagal hapus data");
      }

      if (this.changes === 0) {
        return ctx.reply("Data tidak ditemukan");
      }

      ctx.reply("🗑️ Data berhasil dihapus");
    }
  );
});
bot.command("edit", (ctx) => {
  const parts = ctx.message.text.split(" ");

  const id = parts[1];
  const jumlah = parts[2];
  const kategori = parts.slice(3).join(" ");

  if (!id || !jumlah || !kategori) {
    return ctx.reply(
      "Contoh:\n/edit 2 15000 ayam bakar"
    );
  }

  db.run(
    "UPDATE pengeluaran SET jumlah = ?, kategori = ? WHERE rowid = ?",
    [jumlah, kategori, id],
    function (err) {
      if (err) {
        return ctx.reply("Gagal edit data");
      }

      if (this.changes === 0) {
        return ctx.reply("Data tidak ditemukan");
      }

      ctx.reply(
        `✏️ Data berhasil diupdate\nRp${jumlah} - ${kategori}`
      );
    }
  );
});
bot.command("month", (ctx) => {
  const bulanIni = new Date().getMonth() + 1;

  db.all(
    "SELECT jumlah, tanggal FROM pengeluaran",
    [],
    (err, rows) => {
      if (err) {
        return ctx.reply("Gagal ambil data");
      }

      let total = 0;

      rows.forEach((item) => {
        const parts = item.tanggal.split("/");
        const bulan = parseInt(parts[1]);

        if (bulan === bulanIni) {
          total += item.jumlah;
        }
      });

      ctx.reply(
        `📅 Pengeluaran bulan ini:\n${formatRupiah(total)}`
      );
    }
  );
});
bot.command("stats", (ctx) => {
  db.all(
    `
    SELECT kategori, SUM(jumlah) as total
    FROM pengeluaran
    GROUP BY kategori
    ORDER BY total DESC
    `,
    [],
    (err, rows) => {
      if (err) {
        return ctx.reply("Gagal ambil statistik");
      }

      if (rows.length === 0) {
        return ctx.reply("Belum ada data");
      }

      let text = "📊 Statistik Pengeluaran:\n\n";

      rows.forEach((row) => {
        text += `• ${row.kategori}: ${formatRupiah(row.total)}\n`;
      });

      ctx.reply(text);
    }
  );
});
bot.command("reset", (ctx) => {
  db.run("DELETE FROM pengeluaran", [], (err) => {
    if (err) {
      return ctx.reply("Gagal reset data");
    }

    ctx.reply("🗑 Semua data berhasil dihapus");
  });
});
bot.command("list", (ctx) => {
  db.all(
    `SELECT rowid AS id, tanggal, jumlah, kategori
    FROM pengeluaran
    ORDER BY rowid DESC
    LIMIT 10`,
    [],
    (err, rows) => {
      if (err) {
        return ctx.reply("Gagal ambil data");
      }

      if (rows.length === 0) {
        return ctx.reply("Belum ada pengeluaran");
      }

      let text = "📋 Pengeluaran terakhir:\n\n";

      rows.forEach((row) => {
          text += `${row.id}. ${row.tanggal}. Rp${row.jumlah} - ${row.kategori}\n`;;
      });

      ctx.reply(text);
    }
  );
});
bot.command("week", (ctx) => {
  db.all(
    `SELECT * FROM pengeluaran`,
    [],
    (err, rows) => {
      if (err) {
        return ctx.reply("Gagal ambil data");
      }

      const sekarang = new Date();
      const hari = sekarang.getDay();

      const awalMinggu = new Date(sekarang);
      awalMinggu.setDate(
        sekarang.getDate() - hari
      );

      let total = 0;

      rows.forEach((item) => {
        const parts = item.tanggal.split("/");

        const tanggalData = new Date(
          parts[2],
          parts[1] - 1,
          parts[0]
        );

        if (tanggalData >= awalMinggu) {
          total += item.jumlah;
        }
      });

      ctx.reply(
`📅 Pengeluaran minggu ini:
${formatRupiah(total)}`
      );
    }
  );
});
bot.command("delete", (ctx) => {
  db.get(
    `
    SELECT * FROM pengeluaran
    ORDER BY id DESC
    LIMIT 1
    `,
    [],
    (err, row) => {
      if (err || !row) {
        return ctx.reply(
          "Tidak ada data"
        );
      }

      db.run(
        `DELETE FROM pengeluaran WHERE id = ?`,
        [row.id],
        (err) => {
          if (err) {
            return ctx.reply(
              "Gagal hapus data"
            );
          }

          ctx.reply(
`🗑️ Transaksi terakhir dihapus

${formatRupiah(row.jumlah)} - ${row.kategori}`
          );
        }
      );
    }
  );
});
bot.command("help", (ctx) => {
  ctx.reply(`
📌 Command Bot:

/today - total hari ini
/week - total minggu ini
/month - total bulan ini
/stats - statistik kategori
/list - transaksi terakhir
/delete - hapus transaksi terakhir
/reset - hapus semua data
/help - bantuan
`);
});
bot.telegram.setMyCommands([
  { command: "today", description: "Total hari ini" },
  { command: "week", description: "Total minggu ini" },
  { command: "month", description: "Total bulan ini" },
  { command: "stats", description: "Statistik kategori" },
  { command: "list", description: "Transaksi terakhir" },
  { command: "delete", description: "Hapus transaksi terakhir" },
  { command: "reset", description: "Hapus semua data" },
  { command: "help", description: "Bantuan" }
]);
 bot.hears(/.+/, (ctx) => {
if (ctx.message.text.startsWith("/")) return;
const text =ctx.message.text.toLowerCase();
    if (text.startsWith("/")) return;
    const match = text.match(/(\d+)/);

    if (!match) {
      return ctx.reply("Nominal tidak ditemukan");
    }

    const jumlah = parseInt(match[1]) * 1000;

    let kategori = text
      .replace(match[1], "")
      .replace("ribu", "")
      .replace("rb", "")
      .trim();

   if (kategori.includes("kopi")) {
     kategori = "minum";
   } else if (
     kategori.includes("nasi") ||
     kategori.includes("ayam") ||
     kategori.includes("makan") ||
     kategori.includes("geprek")
   ) {
     kategori = "makan";
   } else if (
     kategori.includes("gopay") ||
     kategori.includes("ovo") ||
     kategori.includes("dana")
   ) {
     kategori = "ewallet";
   } else {
     kategori = "lainnya";
   }
    const kataBuang = [
      "tadi",
      "beli",
      "barusan",
      "habis",
      "aku"
    ];

    kataBuang.forEach((kata) => {
      kategori = kategori.replace(kata, "").trim();
    });

    const tanggal = new Date().toLocaleDateString("id-ID");

db.run(
  `INSERT INTO pengeluaran
  (tanggal, jumlah, kategori)
  VALUES (?, ?, ?)`,
  [tanggal, jumlah, kategori]
);

ctx.reply(
  `Tersimpan ✅\n${formatRupiah(jumlah)} - ${kategori}`
);
});
bot.command("total", (ctx) => {
  db.get(
    "SELECT SUM(jumlah) as total FROM pengeluaran",
    (err, row) => {
      if (err) {
        console.log(err);
        return ctx.reply("Gagal ambil total");
      }

      ctx.reply(
        `💸 Total pengeluaran:\nRp${row.total || 0}`
      );
    }
  );
})

bot.launch();

console.log("Bot jalan...");