import { Command, TreasuryHoldingsChartZ } from "../utils/types";
import { AttachmentBuilder, EmbedBuilder, MessageFlags } from "discord.js";
import { ChartJSNodeCanvas } from "chartjs-node-canvas";
import { registerFont } from "canvas";
import { DAOS, TOKENS } from "@/utils/config";
import { ENV } from "@/utils/env";
import { getSuggestedEntryTimestamps, spaceOutEntries, timeAgo } from "@/utils/utils";


const mappedOptions = DAOS.map(dao => {
  return {
    name: dao,
    value: dao.toLowerCase()
  }
});

export const treasuryChart: Command = {
  name: "treasury_value",
  description: "Display historical treasury & asset value for a selected DAO.",
  options: [
    {
      name: "dao",
      description: "DAO for which you would like to fetch the historical treasury & asset chart for.",
      type: 3,
      required: true,
      choices: mappedOptions,
    },
  ],
  async execute(interaction, options, member, client) {
    const daoName = options.getString("dao");
    const foundDaoName = DAOS.find(d => d.toLowerCase() === daoName);
    if (!interaction || !daoName || !foundDaoName) return;

    //await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    await interaction.deferReply();

    try {
      // Register custom fonts
      try {
        registerFont("./src/fonts/Geist.ttf", { family: "Geist", weight: "regular" });
        registerFont("./src/fonts/Geist_Bold.ttf", { family: "Geist", weight: "bold" });
        registerFont("./src/fonts/Optima.ttf", { family: "Optima", weight: "regular" });
        registerFont("./src/fonts/Optima_Bold.ttf", { family: "Optima", weight: "bold" });
      } catch (fontError) {
        console.warn("Custom fonts not found, using fallback fonts");
      }

      // Fetch data from API
      const response = await fetch(`${ENV.ANALYTICS_API_URL}/dao/treasury/historical/${daoName}`);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      const parsed = TreasuryHoldingsChartZ.parse(data);

      // Use the longest dataset for suggested timestamps
      const longestDataset = [
        parsed.historical_treasury,
        parsed.historical_assets,
        parsed.total_assets
      ].reduce((longest, current) => 
        current.length > longest.length ? current : longest
      );

      const suggestedTimestamps = getSuggestedEntryTimestamps(longestDataset);
      
      // Space out entries for all datasets
      const treasuryEntries = spaceOutEntries(parsed.historical_treasury, suggestedTimestamps);
      const assetsEntries = spaceOutEntries(parsed.historical_assets, suggestedTimestamps);
      const totalAssetsEntries = spaceOutEntries(parsed.total_assets, suggestedTimestamps);
      
      // Prepare chart data using total_assets for labels (should have all timestamps)
      const labels = totalAssetsEntries.map((point: [number, number]) => {
        const date = new Date(point[0]);
        return date.toLocaleDateString();
      });

      // Extract values for each dataset
      const treasuryValues = treasuryEntries.map((point: [number, number]) => point[1]);
      const assetsValues = assetsEntries.map((point: [number, number]) => point[1]);
      const totalAssetsValues = totalAssetsEntries.map((point: [number, number]) => point[1]);

      // Create chart with enhanced styling
      const width = 1800;
      const height = 1000;
      const chartJSNodeCanvas = new ChartJSNodeCanvas({ 
        width, 
        height,
        backgroundColour: '#121212'
      });

      // Calculate min/max for better y-axis scaling across all datasets
      const allValues = [...treasuryValues, ...assetsValues, ...totalAssetsValues];
      const minValue = Math.min(...allValues);
      const maxValue = Math.max(...allValues);
      const padding = (maxValue - minValue) * 0.1;

      const configuration = {
        type: "line" as const,
        data: {
          labels,
          datasets: [
            {
              label: "Treasury Value",
              data: treasuryValues,
              borderColor: "#fbe8bd",
              backgroundColor: (context: any) => {
                const ctx = context.chart.ctx;
                const gradient = ctx.createLinearGradient(0, 0, 0, height/1.2);
                gradient.addColorStop(0, "rgba(251, 232, 189, 0.3)");
                gradient.addColorStop(1, "rgba(251, 232, 189, 0.05)");
                return gradient;
              },
              borderWidth: 3,
              tension: 0.4,
              fill: true,
              pointRadius: 0,
              pointHoverRadius: 6,
              pointBackgroundColor: "#fbe8bd",
              pointBorderColor: "#121212",
              pointBorderWidth: 2,
              pointHoverBackgroundColor: "#ffffff",
              pointHoverBorderColor: "#fbe8bd"
            },
            {
              label: "Assets Value",
              data: assetsValues,
              borderColor: "#2978a0",
              backgroundColor: (context: any) => {
                const ctx = context.chart.ctx;
                const gradient = ctx.createLinearGradient(0, 0, 0, height/1.2);
                gradient.addColorStop(0, "#2978a08d");
                gradient.addColorStop(1, "rgba(130, 200, 255, 0.05)");
                return gradient;
              },
              borderWidth: 3,
              tension: 0.4,
              fill: true,
              pointRadius: 0,
              pointHoverRadius: 6,
              pointBackgroundColor: "#2978a0",
              pointBorderColor: "#121212",
              pointBorderWidth: 2,
              pointHoverBackgroundColor: "#ffffff",
              pointHoverBorderColor: "#2978a0"
            },
            {
              label: "Total Assets",
              data: totalAssetsValues,
              borderColor: "#90ee90",
              backgroundColor: (context: any) => {
                const ctx = context.chart.ctx;
                const gradient = ctx.createLinearGradient(0, 0, 0, height/1.2);
                gradient.addColorStop(0, "rgba(144, 238, 144, 0.3)");
                gradient.addColorStop(1, "rgba(144, 238, 144, 0.05)");
                return gradient;
              },
              borderWidth: 3,
              tension: 0.4,
              fill: true,
              pointRadius: 0,
              pointHoverRadius: 6,
              pointBackgroundColor: "#54a354ff",
              pointBorderColor: "#121212",
              pointBorderWidth: 2,
              pointHoverBackgroundColor: "#ffffff",
              pointHoverBorderColor: "#90ee90"
            }
          ]
        },
        options: {
          responsive: false,
          layout: {
            padding: {
              left: 10,
              right: 20,
              top: 8,
              bottom: 15
            }
          },
          plugins: {
            title: {
              display: true,
              text: ` ${foundDaoName} Treasury & Assets`,
              font: {
                size: 48,
                family: "Optima, 'Segoe UI', 'Arial', sans-serif",
                weight: "normal" as const,
              },
              color: "#ffffff",
              padding: {
                top: 20,
                left: 20,
                bottom: 50
              },
              align: "start" as const
            },
            legend: {
              display: true,
              position: "top" as const,
              align: "end" as const,
              labels: {
                color: "#ffffff",
                font: {
                  size: 16,
                  family: "Geist, 'Segoe UI', 'Arial', sans-serif",
                },
                padding: 15,
                usePointStyle: true,
                pointStyle: "circle"
              }
            },
            tooltip: {
              backgroundColor: "rgba(0, 0, 0, 0.8)",
              titleColor: "#fbe8bd",
              bodyColor: "#ffffff",
              borderColor: "#fbe8bd",
              borderWidth: 2,
              padding: 12,
              displayColors: true,
              titleFont: {
                size: 18,
                family: "Geist, 'Segoe UI', 'Arial', sans-serif",
                weight: "bold" as const
              },
              bodyFont: {
                family: "Geist, 'Segoe UI', 'Arial', sans-serif",
                size: 18
              },
              callbacks: {
                label: function(context: any) {
                  let label = context.dataset.label || '';
                  if (label) {
                    label += ': ';
                  }
                  label += '$' + context.parsed.y.toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2
                  });
                  return label;
                }
              }
            }
          },
          scales: {
            x: {
              display: true,
              ticks: {
                color: "#b0b0b0",
                maxRotation: 45,
                minRotation: 45,
                font: {
                  family: "Geist, 'Segoe UI', 'Arial', sans-serif",
                  size: 16
                },
                maxTicksLimit: 15
              },
              grid: {
                color: "rgba(255, 255, 255, 0.1)",
                drawBorder: false
              }
            },
            y: {
              display: true,
              title: {
                display: true,
                text: "Value (USD)",
                color: "#ffffff",
                font: {
                  family: "Geist, 'Segoe UI', 'Arial', sans-serif",
                  size: 22,
                  weight: "normal" as const
                },
                padding: 10
              },
              ticks: {
                color: "#b0b0b0",
                font: {
                  size: 18,
                  family: "Geist, 'Segoe UI', 'Arial', sans-serif",
                },
                callback: function(value: any) {
                  return '$' + value.toLocaleString();
                }
              },
              grid: {
                color: "rgba(255, 255, 255, 0.1)",
                drawBorder: false
              },
              min: minValue > padding ? minValue - padding : 0,
              max: maxValue + padding
            }
          }
        }
      };

      const imageBuffer = await chartJSNodeCanvas.renderToBuffer(configuration);
      
      // Load the canvas library to add logos
      const { createCanvas, loadImage: canvasLoadImage } = await import("canvas");
      const canvas = createCanvas(width, height);
      const ctx = canvas.getContext("2d");
      
      // Draw the chart as background
      const chartImage = await canvasLoadImage(imageBuffer);
      ctx.drawImage(chartImage, 0, 0);
      
      // Add logos
      try {
        const logoHeight = 60;
        const logoWidth = 314;
        const padding = 25;

        const rightLogoUrl = "https://cdn.inevitable.science/static/img/branding/logo.svg";
        const rightLogo = await canvasLoadImage(rightLogoUrl);
        ctx.drawImage(rightLogo, width - logoWidth - padding, padding, logoWidth, logoHeight);
      } catch (logoError) {
        console.warn("Logo images not found or failed to load, skipping logos:", logoError);
      }
      
      const finalBuffer = canvas.toBuffer("image/png");
      const attachment = new AttachmentBuilder(finalBuffer, { 
        name: "treasury-chart.png" 
      });

      // Get latest values for embed description
      const latestTreasury = treasuryEntries[treasuryEntries.length - 1][1];
      const latestAssets = assetsEntries[assetsEntries.length - 1][1];
      const latestTotal = totalAssetsEntries[totalAssetsEntries.length - 1][1];

      const embed = new EmbedBuilder()
        .setTitle(`Historical ${foundDaoName} Treasury & Assets`)
        .setDescription(
          `**Current Values:**\n` +
          `*Treasury:* $${latestTreasury.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}\n` +
          `*Assets:* $${latestAssets.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}\n` +
          `*Total:* $${latestTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
        )
        .setColor("#828282")
        .setImage("attachment://treasury-chart.png")
        .setTimestamp()
        .setFooter({ 
          text: `Data last updated ${timeAgo(totalAssetsEntries[totalAssetsEntries.length - 1][0])}` 
        });

      await interaction.editReply({
        embeds: [embed],
        files: [attachment]
      });

    } catch (error) {
      console.error("Error generating chart:", error);
      await interaction.editReply({
        content: `Failed to generate chart`
      });
    }
  }
};