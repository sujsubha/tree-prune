package com.treeprune.guidance;

import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.treeprune.plan.ProposedCut;

@Service
public class GuidanceService {
    private final Map<String, SpeciesGuidance> bySpecies;
    private final ZoneId zone;
    private final Clock clock;

    public GuidanceService(List<SpeciesGuidance> modules, @Value("${treeprune.guidance-zone}") String zone) {
        this.bySpecies = modules.stream().collect(Collectors.toMap(SpeciesGuidance::speciesCode, Function.identity()));
        this.zone = ZoneId.of(zone);
        this.clock = Clock.system(this.zone);
    }

    public List<PlanWarning> warningsFor(String speciesCode, List<ProposedCut> cuts) {
        List<PlanWarning> out = new ArrayList<>();
        SpeciesGuidance g = bySpecies.get(speciesCode);
        if (g != null) {
            out.addAll(g.warnings(LocalDate.now(clock), cuts));
        }
        out.addAll(GeneralGuidance.warnings(cuts));
        return out;
    }
}
