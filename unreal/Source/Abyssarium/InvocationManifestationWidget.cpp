#include "InvocationManifestationWidget.h"
#include "Blueprint/WidgetTree.h"
#include "Components/Overlay.h"
#include "Components/OverlaySlot.h"
#include "Components/TextBlock.h"

#define LOCTEXT_NAMESPACE "AbyssariumManifestation"

TSharedRef<SWidget> UInvocationManifestationWidget::RebuildWidget()
{
    if (WidgetTree && !WidgetTree->RootWidget)
    {
        UOverlay* Root = WidgetTree->ConstructWidget<UOverlay>();
        WidgetTree->RootWidget = Root;
        Readout = WidgetTree->ConstructWidget<UTextBlock>();
        Readout->SetJustification(ETextJustify::Center);
        Readout->SetShadowColorAndOpacity(FLinearColor::Black);
        Readout->SetShadowOffset(FVector2D(1, 2));
        UOverlaySlot* Layer = Root->AddChildToOverlay(Readout);
        Layer->SetHorizontalAlignment(HAlign_Center);
        Layer->SetVerticalAlignment(VAlign_Top);
        Layer->SetPadding(FMargin(12, 32, 12, 0));
    }
    return Super::RebuildWidget();
}

void UInvocationManifestationWidget::Present(FName Signature, const FInvocationRitualFrame& Frame, const FText& Caption)
{
    static const FText Labels[] = {
        LOCTEXT("Anticipation", "Anticipation"), LOCTEXT("Apparition", "Apparition"),
        LOCTEXT("Stabilisation", "Stabilisation"), LOCTEXT("Residue", "Résidu")
    };
    if (Frame.Phase < 0 || Frame.Phase >= static_cast<int32>(UE_ARRAY_COUNT(Labels))) return;
    const FText& Label = Labels[Frame.Phase];
    if (Readout)
    {
        const FText Heading = FText::Format(LOCTEXT("Heading", "{0} / 4 · {1}"), Frame.Phase + 1, Label);
        Readout->SetText(Caption.IsEmpty() ? Heading :
            FText::Format(LOCTEXT("Caption", "{0}\n{1}"), Heading, Caption));
    }
    PhaseChanged(Signature, Frame, Label, Caption);
}

#undef LOCTEXT_NAMESPACE
